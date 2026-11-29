import * as convApi from '@core/api/endpoints/community/conversations.api';
import * as supApi from '@core/api/endpoints/community/support.api';
import {mapChatMessage, mapMessages} from '@core/api/endpoints/community/conversations.mapper';
import {mapSupportMessages} from '@core/api/endpoints/community/support.mapper';
import type {EnvelopeResult} from '@core/network';
import {
  chatStore,
  CATCH_UP_MAX_PAGES,
  CATCH_UP_PAGE_SIZE,
} from '../src/features/community/store/chatStore';
import {
  applyIncomingMessage,
  conversationsStore,
} from '../src/features/community/store/conversationsStore';
import {supportStore} from '../src/features/community/store/supportStore';
import {isRateLimited} from '@core/network';

jest.mock('@core/network', () => ({isRateLimited: jest.fn(() => false)}));
jest.mock('@core/session', () => ({
  sessionStore: {
    getAccessProof: jest.fn(() => 'proof.sig'),
    getSession: jest.fn(() => ({subscriptionActive: true})),
    onSessionCleared: jest.fn(),
    expireSession: jest.fn(),
  },
}));
jest.mock('@core/api/endpoints/community/conversations.api', () => ({
  MESSAGE_MAX_LENGTH: 4000,
  listConversations: jest.fn(),
  fetchMessages: jest.fn(),
  sendMessage: jest.fn(),
}));
jest.mock('@core/api/endpoints/community/support.api', () => ({
  SUPPORT_MESSAGE_MAX_LENGTH: 4000,
  SUPPORT_MESSAGE_ID_MAX_LENGTH: 64,
  openSupport: jest.fn(),
  fetchSupportMessages: jest.fn(),
  sendSupportMessage: jest.fn(),
}));
jest.mock('@core/api/endpoints/community/me.api', () => ({fetchCommunityMe: jest.fn()}));

const conv = jest.mocked(convApi);
const sup = jest.mocked(supApi);

const msg = (id: string, createdAt: number) => ({
  id, authorId: 'DSI-0002', author: null, kind: 'text' as const, body: id, createdAt,
});
const smsg = (id: string, createdAt: number) => ({
  id, official: true, displayName: 'Support DSI', kind: 'text' as const, body: id, createdAt, deliveredToAdminAt: null,
});
const page = (items: unknown[], hasMore?: boolean) =>
  ({kind: 'success' as const, items: items as never, ...(hasMore === undefined ? {} : {hasMore})});
const failure = {
  kind: 'failure' as const, errorKind: 'network' as const, status: 0, code: 'NETWORK_ERROR', field: null, retryAfterSeconds: null,
};
const chat = () => chatStore.getState().chats.cv_1;

const env = (data: unknown): EnvelopeResult => ({success: true, error: null, code: null, data, status: 200});

beforeEach(() => {
  jest.clearAllMocks();
  (isRateLimited as jest.Mock).mockReturnValue(false);
  chatStore.reset();
  supportStore.reset();
  conversationsStore.reset();
});

describe('mappers : after / hasMore', () => {
  it('mapChatMessage : un message valide, un message sans id ou sans date', () => {
    expect(mapChatMessage({id: 'a', authorId: 'DSI-1', type: 'text', body: 'x', createdAt: 5})?.body).toBe('x');
    expect(mapChatMessage({type: 'text', createdAt: 5})).toBeNull();
    expect(mapChatMessage({id: 'a'})).toBeNull();
    expect(mapChatMessage('texte')).toBeNull();
  });

  it('mapMessages : hasMore présent seulement quand le Worker le donne', () => {
    const items = [{id: 'a', createdAt: 1}];
    const withMore = mapMessages(env({items, hasMore: true}));
    expect(withMore.kind === 'success' && withMore.hasMore).toBe(true);
    const without = mapMessages(env({items}));
    expect(without.kind === 'success' && 'hasMore' in without).toBe(false);
  });

  it('mapSupportMessages : hasMore repris, ordre chronologique', () => {
    const res = mapSupportMessages(env({items: [{id: 'b', createdAt: 2}, {id: 'a', createdAt: 1}], hasMore: false}));
    expect(res.kind === 'success' && res.items.map(m => m.id)).toEqual(['a', 'b']);
    expect(res.kind === 'success' && res.hasMore).toBe(false);
  });
});

describe('chatStore.receive', () => {
  it('ignoré si la conversation n\'a pas été ouverte', () => {
    expect(chatStore.receive('cv_1', msg('a', 1))).toBe(false);
    expect(chatStore.getState().chats).toEqual({});
  });

  it('rangé et dédoublonné dans une conversation ouverte', async () => {
    conv.fetchMessages.mockResolvedValue(page([msg('a', 1)]));
    await chatStore.open('cv_1');
    expect(chatStore.receive('cv_1', msg('b', 2))).toBe(true);
    chatStore.receive('cv_1', msg('b', 2));
    expect(chat().messages.map(m => m.id)).toEqual(['a', 'b']);
  });

  it('message reçu pendant la lecture initiale : conservé', async () => {
    let release: (v: unknown) => void = () => undefined;
    conv.fetchMessages.mockReturnValue(
      new Promise(r => {
        release = r;
      }) as never,
    );
    const opening = chatStore.open('cv_1');
    chatStore.receive('cv_1', msg('live', 5));
    release(page([msg('a', 1)]));
    await opening;
    expect(chat().messages.map(m => m.id)).toEqual(['a', 'live']);
  });
});

describe('chatStore.catchUp', () => {
  beforeEach(async () => {
    conv.fetchMessages.mockResolvedValueOnce(page([msg('a', 1), msg('b', 2)]));
    await chatStore.open('cv_1');
    conv.fetchMessages.mockClear();
  });

  it('demande les messages après le plus récent connu', async () => {
    conv.fetchMessages.mockResolvedValueOnce(page([msg('c', 3)], false));
    await chatStore.catchUp('cv_1');
    expect(conv.fetchMessages).toHaveBeenCalledTimes(1);
    expect(conv.fetchMessages).toHaveBeenCalledWith('cv_1', {limit: CATCH_UP_PAGE_SIZE, after: 2});
    expect(chat().messages.map(m => m.id)).toEqual(['a', 'b', 'c']);
  });

  it('répète tant que hasMore, avec le dernier reçu', async () => {
    conv.fetchMessages
      .mockResolvedValueOnce(page([msg('c', 3), msg('d', 4)], true))
      .mockResolvedValueOnce(page([msg('e', 5)], false));
    await chatStore.catchUp('cv_1');
    expect(conv.fetchMessages).toHaveBeenNthCalledWith(2, 'cv_1', {limit: CATCH_UP_PAGE_SIZE, after: 4});
    expect(chat().messages.map(m => m.id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('page vide malgré hasMore : arrêt (pas de boucle)', async () => {
    conv.fetchMessages.mockResolvedValue(page([], true));
    await chatStore.catchUp('cv_1');
    expect(conv.fetchMessages).toHaveBeenCalledTimes(1);
  });

  it('plafonné à 20 pages', async () => {
    let t = 10;
    conv.fetchMessages.mockImplementation(async () => page([msg(`x${t}`, (t += 1))], true));
    await chatStore.catchUp('cv_1');
    expect(conv.fetchMessages).toHaveBeenCalledTimes(CATCH_UP_MAX_PAGES);
  });

  it('échec : silencieux, messages conservés', async () => {
    conv.fetchMessages.mockResolvedValueOnce(failure);
    await chatStore.catchUp('cv_1');
    expect(chat().status).toBe('ready');
    expect(chat().messages).toHaveLength(2);
  });

  it('limitation de débit : aucun appel', async () => {
    (isRateLimited as jest.Mock).mockReturnValue(true);
    await chatStore.catchUp('cv_1');
    expect(conv.fetchMessages).not.toHaveBeenCalled();
  });

  it('conversation non ouverte : aucun appel', async () => {
    await chatStore.catchUp('autre');
    expect(conv.fetchMessages).not.toHaveBeenCalled();
  });

  it('aucun message connu : relit la dernière page', async () => {
    chatStore.reset();
    conv.fetchMessages.mockResolvedValueOnce(page([]));
    await chatStore.open('cv_1');
    conv.fetchMessages.mockClear();
    conv.fetchMessages.mockResolvedValueOnce(page([msg('z', 9)]));
    await chatStore.catchUp('cv_1');
    expect(conv.fetchMessages).toHaveBeenCalledWith('cv_1', {limit: 50});
    expect(chat().messages.map(m => m.id)).toEqual(['z']);
  });
});

describe('supportStore.receive / catchUp', () => {
  beforeEach(async () => {
    sup.openSupport.mockResolvedValue({kind: 'success', id: 't', created: false} as never);
    sup.fetchSupportMessages.mockResolvedValueOnce(page([smsg('a', 1)]));
    await supportStore.open();
    sup.fetchSupportMessages.mockClear();
  });

  it('receive : rangé et dédoublonné', () => {
    expect(supportStore.receive(smsg('b', 2))).toBe(true);
    supportStore.receive(smsg('b', 2));
    expect(supportStore.getState().messages.map(m => m.id)).toEqual(['a', 'b']);
  });

  it('receive : ignoré si le fil n\'est pas ouvert', () => {
    supportStore.reset();
    expect(supportStore.receive(smsg('b', 2))).toBe(false);
  });

  it('catchUp : after + hasMore', async () => {
    sup.fetchSupportMessages
      .mockResolvedValueOnce(page([smsg('b', 2)], true))
      .mockResolvedValueOnce(page([smsg('c', 3)], false));
    await supportStore.catchUp();
    expect(sup.fetchSupportMessages).toHaveBeenNthCalledWith(1, {limit: 100, after: 1});
    expect(sup.fetchSupportMessages).toHaveBeenNthCalledWith(2, {limit: 100, after: 2});
    expect(supportStore.getState().messages.map(m => m.id)).toEqual(['a', 'b', 'c']);
  });

  it('catchUp : échec silencieux', async () => {
    sup.fetchSupportMessages.mockResolvedValueOnce(failure);
    await supportStore.catchUp();
    expect(supportStore.getState().messages).toHaveLength(1);
  });
});

describe('conversationsStore.applyIncomingMessage', () => {
  const summary = (id: string, lastMessageAt: number) => ({
    id, type: 'direct' as const, title: id, spaceId: null, peer: null, lastMessage: 'avant', lastMessageAt, createdAt: 1,
  });

  it('met à jour l\'aperçu et remonte la conversation en tête', () => {
    conversationsStore.api.setState({data: [summary('c1', 10), summary('c2', 5)], status: 'success'});
    expect(applyIncomingMessage('c2', msg('m', 99))).toBe(true);
    const data = conversationsStore.getState().data;
    expect(data?.map(c => c.id)).toEqual(['c2', 'c1']);
    expect(data?.[0]).toMatchObject({lastMessage: 'm', lastMessageAt: 99});
  });

  it('message-fichier : aperçu vide', () => {
    conversationsStore.api.setState({data: [summary('c1', 10)], status: 'success'});
    applyIncomingMessage('c1', {...msg('f', 50), kind: 'file', body: ''});
    expect(conversationsStore.getState().data?.[0].lastMessage).toBeNull();
  });

  it('liste non chargée ou conversation inconnue : faux', () => {
    expect(applyIncomingMessage('c1', msg('m', 1))).toBe(false);
    conversationsStore.api.setState({data: [summary('c1', 10)], status: 'success'});
    expect(applyIncomingMessage('autre', msg('m', 1))).toBe(false);
  });
});
