import notifee from '@notifee/react-native';
import {
  CHANNEL_IDS,
  ensureNotificationChannels,
} from '@core/platform/notificationChannels';
import {
  mapAuthorization,
  readNotificationPermission,
} from '@core/platform/notificationPermission';
import {displayVisiblePush, parsePushMessage} from '@core/platform/pushMessages';
import pushEn from '@shared/i18n/locales/push.en.json';
import pushFr from '@shared/i18n/locales/push.fr.json';

const n = notifee as jest.Mocked<typeof notifee>;
const labels = {
  messages: 'M',
  support: 'S',
  contacts: 'C',
  calls_missed: 'A',
  quota: 'Q',
};

beforeEach(() => jest.clearAllMocks());

describe('canaux', () => {
  it('les 5 identifiants du contrat, dans cet ordre', () => {
    expect([...CHANNEL_IDS]).toEqual(['messages', 'support', 'contacts', 'calls_missed', 'quota']);
  });
  it('crée les 5 canaux avec leur nom ; rappel idempotent (mêmes identifiants)', async () => {
    expect(await ensureNotificationChannels(labels)).toBe(true);
    expect(await ensureNotificationChannels({...labels, messages: 'Messages'})).toBe(true);
    const calls = n.createChannel.mock.calls.map(c => c[0]);
    expect(calls.slice(0, 5).map(c => c.id)).toEqual([...CHANNEL_IDS]);
    expect(calls.slice(5).map(c => c.id)).toEqual([...CHANNEL_IDS]);
    expect(calls[0]).toMatchObject({id: 'messages', name: 'M', importance: 4});
    expect(calls[2]).toMatchObject({id: 'contacts', importance: 3});
  });
  it('Android refuse : faux, sans lever', async () => {
    n.createChannel.mockRejectedValueOnce(new Error('x'));
    expect(await ensureNotificationChannels(labels)).toBe(false);
  });
  it('libellés des canaux : mêmes clés fr/en, une par canal', () => {
    expect(Object.keys(pushFr.push.channel).sort()).toEqual([...CHANNEL_IDS].sort());
    expect(Object.keys(pushEn.push.channel).sort()).toEqual([...CHANNEL_IDS].sort());
  });
});

describe('permission', () => {
  it('correspondance des états', () => {
    expect(mapAuthorization(1)).toBe('granted');
    expect(mapAuthorization(2)).toBe('granted');
    expect(mapAuthorization(0)).toBe('denied');
    expect(mapAuthorization(-1)).toBe('undetermined');
  });
  it('lecture : refusée ou erreur, sans lever', async () => {
    n.getNotificationSettings.mockResolvedValueOnce({authorizationStatus: 0} as never);
    expect(await readNotificationPermission()).toBe('denied');
    n.getNotificationSettings.mockRejectedValueOnce(new Error('x'));
    expect(await readNotificationPermission()).toBe('undetermined');
  });
});

describe('lecture des push', () => {
  it('famille B : notification visible, canal et tag du Worker, données de routage', () => {
    const p = parsePushMessage({
      notification: {title: 'Awa', body: 'Nouveau message', android: {channelId: 'messages', tag: 'cv_1'}},
      data: {conversationId: 'cv_1', messageId: 'm_9', n: {x: 1}},
    });
    expect(p).toEqual({
      kind: 'visible',
      title: 'Awa',
      body: 'Nouveau message',
      channelId: 'messages',
      tag: 'cv_1',
      data: {conversationId: 'cv_1', messageId: 'm_9'},
    });
  });
  it('canal inconnu : null (repli sur « messages » à l\'affichage)', () => {
    const p = parsePushMessage({notification: {title: 't', android: {channelId: 'autre'}}});
    expect(p.kind === 'visible' && p.channelId).toBeNull();
  });
  it('famille A (appels) : données seules, type conservé', () => {
    const p = parsePushMessage({data: {dsi_type: 'call_incoming', callId: 'c1'}});
    expect(p).toEqual({kind: 'data', type: 'call_incoming', data: {dsi_type: 'call_incoming', callId: 'c1'}});
  });
  it('message vide : données seules, sans type', () => {
    expect(parsePushMessage({})).toEqual({kind: 'data', type: null, data: {}});
  });
  it('affichage premier plan : id = tag, canal, ouverture de l\'app', async () => {
    const ok = await displayVisiblePush({
      kind: 'visible', title: 'a', body: 'b', channelId: null, tag: 'cv_1', data: {k: 'v'},
    });
    expect(ok).toBe(true);
    expect(n.displayNotification).toHaveBeenCalledWith({
      id: 'cv_1',
      title: 'a',
      body: 'b',
      data: {k: 'v'},
      android: {channelId: 'messages', pressAction: {id: 'default'}},
    });
  });
});
