import {readInitialOpenedPush, watchOpenedPush} from '@core/platform/pushOpened';
import {
  handleOpenedPush,
  PENDING_TTL_MS,
  resetPushNavigationForTests,
  startPushNavigation,
  tryConsume,
} from '../src/app/navigation/pushNavigation';

let mockHasSession = true;
let mockReady = true;
let mockRouteNames: string[] = ['Community', 'Academy'];
let mockCurrent: {name: string; params?: unknown} | undefined;
let mockStateListener: (() => void) | null = null;

jest.mock('@core/session', () => ({
  sessionStore: {hasSession: jest.fn(() => mockHasSession), subscribe: jest.fn(() => jest.fn())},
}));
jest.mock('../src/app/navigation/navigationRef', () => ({
  navigationRef: {
    isReady: jest.fn(() => mockReady),
    getRootState: jest.fn(() => ({routeNames: mockRouteNames})),
    getCurrentRoute: jest.fn(() => mockCurrent),
    navigate: jest.fn(),
    addListener: jest.fn((_t: string, l: () => void) => {
      mockStateListener = l;
      return jest.fn();
    }),
  },
}));
jest.mock('@core/platform/pushOpened', () => ({
  readInitialOpenedPush: jest.fn(async () => null),
  watchOpenedPush: jest.fn(() => jest.fn()),
}));
jest.mock('@features/community/store/conversationsStore', () => ({
  conversationsStore: {
    getState: jest.fn(() => ({data: [{id: 'cv_1', title: 'Équipe DSI', type: 'group'}]})),
  },
}));

const nav = jest.requireMock('../src/app/navigation/navigationRef').navigationRef;
const msg = (id = 'cv_1', extra: Record<string, string> = {}) => ({
  channelId: 'messages',
  title: 'Awa',
  data: {conversationId: id, conversationType: 'direct', ...extra},
});

beforeEach(() => {
  jest.clearAllMocks();
  resetPushNavigationForTests();
  mockHasSession = true;
  mockReady = true;
  mockRouteNames = ['Community', 'Academy'];
  mockCurrent = undefined;
  mockStateListener = null;
});

describe('app prête', () => {
  it('discussion : onglet Communauté, bon écran, paramètres connus de la liste', () => {
    handleOpenedPush(msg());
    expect(nav.navigate).toHaveBeenCalledWith('Community', {
      screen: 'Chat',
      params: {id: 'cv_1', title: 'Équipe DSI', type: 'group'},
      initial: false,
    });
  });
  it('support, contacts, appels et quota : écrans du tableau', () => {
    handleOpenedPush({channelId: 'support', title: 's', data: {conversationId: 'x', messageId: 'm'}});
    handleOpenedPush({channelId: 'contacts', title: 'c', data: {relationId: 'r'}});
    handleOpenedPush({channelId: 'quota', title: 'q', data: {periode: 'p'}});
    expect(nav.navigate.mock.calls.map((c: unknown[]) => (c[1] as {screen: string}).screen)).toEqual([
      'Support',
      'Contacts',
      'Chats',
    ]);
  });
  it('push d\'appel (famille A) : rien', () => {
    handleOpenedPush({channelId: null, title: '', data: {dsi_type: 'call_incoming', callId: 'c'}});
    expect(nav.navigate).not.toHaveBeenCalled();
  });
  it('déjà sur cette discussion : pas de navigation', () => {
    mockCurrent = {name: 'Chat', params: {id: 'cv_1'}};
    handleOpenedPush(msg());
    expect(nav.navigate).not.toHaveBeenCalled();
  });
  it('autre discussion ouverte : navigation', () => {
    mockCurrent = {name: 'Chat', params: {id: 'cv_9'}};
    handleOpenedPush(msg());
    expect(nav.navigate).toHaveBeenCalledTimes(1);
  });
  it('même notification livrée deux fois : une seule navigation', () => {
    handleOpenedPush(msg());
    handleOpenedPush(msg());
    expect(nav.navigate).toHaveBeenCalledTimes(1);
  });
});

describe('app pas prête (lancement à froid, pas connecté)', () => {
  it('attend la connexion puis la navigation, et y va une seule fois', () => {
    mockHasSession = false;
    mockRouteNames = ['Login'];
    handleOpenedPush(msg());
    expect(nav.navigate).not.toHaveBeenCalled();
    mockHasSession = true;
    expect(tryConsume()).toBe(false); // navigateur membre pas encore monté
    mockRouteNames = ['Community'];
    expect(tryConsume()).toBe(true);
    expect(tryConsume()).toBe(false);
    expect(nav.navigate).toHaveBeenCalledTimes(1);
  });
  it('la navigation prête déclenche la cible via l\'événement « state »', () => {
    mockReady = false;
    startPushNavigation();
    handleOpenedPush(msg());
    expect(nav.navigate).not.toHaveBeenCalled();
    mockReady = true;
    mockStateListener?.();
    expect(nav.navigate).toHaveBeenCalledTimes(1);
  });
  it('cible périmée après 2 min : abandonnée', () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1_000_000);
    mockHasSession = false;
    handleOpenedPush(msg());
    now.mockReturnValue(1_000_000 + PENDING_TTL_MS + 1);
    mockHasSession = true;
    expect(tryConsume()).toBe(false);
    expect(nav.navigate).not.toHaveBeenCalled();
    now.mockRestore();
  });
});

describe('sources', () => {
  it('notification qui a lancé l\'app : traitée', async () => {
    (readInitialOpenedPush as jest.Mock).mockResolvedValueOnce({channelId: 'support', title: 's', data: {conversationId: 'x'}});
    startPushNavigation();
    await new Promise(r => setImmediate(r));
    expect(nav.navigate).toHaveBeenCalledWith('Community', {screen: 'Support', initial: false});
  });
  it('notification touchée app ouverte : traitée ; idempotent et se débranche', () => {
    const stop = startPushNavigation();
    expect(startPushNavigation()).toBe(stop);
    const listener = (watchOpenedPush as jest.Mock).mock.calls[0][0];
    listener({channelId: 'contacts', title: 'c', data: {relationId: 'r'}});
    expect(nav.navigate).toHaveBeenCalledWith('Community', {screen: 'Contacts', initial: false});
    stop();
  });
});
