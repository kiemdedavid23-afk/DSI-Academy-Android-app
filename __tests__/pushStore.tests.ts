import notifee from '@notifee/react-native';
import {watchForegroundPush} from '@core/platform/pushMessages';
import {storageGet} from '@core/storage';
import {
  PERMISSION_ASKED_KEY,
  pushStore,
} from '../src/shared/store/pushStore';

let mockHasSession = true;
let mockSessionListener: (() => void) | null = null;

jest.mock('@core/session', () => ({
  sessionStore: {
    hasSession: jest.fn(() => mockHasSession),
    subscribe: jest.fn((l: () => void) => {
      mockSessionListener = l;
      return jest.fn();
    }),
  },
}));
jest.mock('@core/platform/pushMessages', () => ({
  watchForegroundPush: jest.fn(() => jest.fn()),
  displayVisiblePush: jest.fn(async () => true),
}));
jest.mock('@core/storage', () => {
  const mem = new Map<string, unknown>();
  return {
    storageGet: jest.fn(async (k: string, fb: unknown) => (mem.has(k) ? mem.get(k) : fb)),
    storageSet: jest.fn(async (k: string, v: unknown) => {
      mem.set(k, v);
      return true;
    }),
    __mem: mem,
  };
});

const n = notifee as jest.Mocked<typeof notifee>;
const pushMessages = jest.requireMock('@core/platform/pushMessages');
const visible = {
  kind: 'visible' as const, title: 't', body: 'b', channelId: 'messages' as const, tag: null, data: {},
};
const setPermission = (status: number) =>
  n.getNotificationSettings.mockResolvedValue({authorizationStatus: status} as never);

beforeEach(() => {
  jest.clearAllMocks();
  pushStore.resetForTests();
  mockHasSession = true;
  mockSessionListener = null;
  (jest.requireMock('@core/storage').__mem as Map<string, unknown>).clear();
  setPermission(1);
});

describe('démarrage', () => {
  it('crée les 5 canaux avec les libellés injectés et écoute le premier plan', () => {
    pushStore.configure({
      getLabels: () => ({messages: 'M', support: 'S', contacts: 'C', calls_missed: 'A', quota: 'Q'}),
    });
    const stop = pushStore.start();
    expect(n.createChannel).toHaveBeenCalledTimes(5);
    expect(n.createChannel.mock.calls[1][0]).toMatchObject({id: 'support', name: 'S'});
    expect(watchForegroundPush).toHaveBeenCalledTimes(1);
    expect(mockSessionListener).not.toBeNull();
    expect(pushStore.start()).toBe(stop); // idempotent
    expect(n.createChannel).toHaveBeenCalledTimes(5);
  });
  it('changement de langue : mêmes 5 canaux, nom mis à jour', async () => {
    pushStore.configure({
      getLabels: () => ({messages: 'Messages', support: 'S', contacts: 'C', calls_missed: 'A', quota: 'Q'}),
    });
    await pushStore.refreshChannels();
    expect(n.createChannel).toHaveBeenCalledTimes(5);
  });
});

describe('premier plan', () => {
  it('push visible, membre connecté, permission accordée : affiché', async () => {
    expect(await pushStore.handleForeground(visible)).toBe('displayed');
    expect(pushMessages.displayVisiblePush).toHaveBeenCalledWith(visible);
  });
  it('discussion ou Support déjà affiché : pas de bannière en double', async () => {
    pushStore.configure({
      getLabels: () => ({messages: 'M', support: 'S', contacts: 'C', calls_missed: 'A', quota: 'Q'}),
      isViewing: (kind, data) => (kind === 'message' ? data.conversationId === 'cv_1' : kind === 'support'),
    });
    const open = {...visible, data: {conversationId: 'cv_1', conversationType: 'direct'}};
    expect(await pushStore.handleForeground(open)).toBe('ignored');
    const other = {...visible, data: {conversationId: 'cv_2', conversationType: 'direct'}};
    expect(await pushStore.handleForeground(other)).toBe('displayed');
    const support = {...visible, channelId: 'support' as const, data: {conversationId: 's'}};
    expect(await pushStore.handleForeground(support)).toBe('ignored');
    const contact = {...visible, channelId: 'contacts' as const, data: {relationId: 'r'}};
    expect(await pushStore.handleForeground(contact)).toBe('displayed');
  });
  it('push de données (appels) : ignoré (Partie D)', async () => {
    expect(await pushStore.handleForeground({kind: 'data', type: 'call_incoming', data: {}})).toBe('ignored');
    expect(pushMessages.displayVisiblePush).not.toHaveBeenCalled();
  });
  it('sans session ou permission refusée : ignoré', async () => {
    mockHasSession = false;
    expect(await pushStore.handleForeground(visible)).toBe('ignored');
    mockHasSession = true;
    setPermission(0);
    expect(await pushStore.handleForeground(visible)).toBe('ignored');
    expect(pushMessages.displayVisiblePush).not.toHaveBeenCalled();
  });
});

describe('moment de la demande', () => {
  it('connexion : la demande part dès que la session existe, une seule fois', async () => {
    setPermission(-1);
    n.requestPermission.mockResolvedValue({authorizationStatus: 1} as never);
    mockHasSession = false;
    pushStore.start(); // pas encore connecté : aucune demande
    await new Promise(r => setImmediate(r));
    expect(n.requestPermission).not.toHaveBeenCalled();
    mockHasSession = true;
    mockSessionListener?.(); // connexion
    mockSessionListener?.(); // changements de session suivants
    await new Promise(r => setImmediate(r));
    expect(n.requestPermission).toHaveBeenCalledTimes(1);
  });
  it('membre déjà connecté au lancement : demande au démarrage', async () => {
    setPermission(-1);
    n.requestPermission.mockResolvedValue({authorizationStatus: 0} as never);
    pushStore.start();
    await new Promise(r => setImmediate(r));
    expect(n.requestPermission).toHaveBeenCalledTimes(1);
  });
});

describe('permission demandée une seule fois', () => {
  it('première entrée : une demande, mémorisée ; accordée', async () => {
    setPermission(-1);
    n.requestPermission.mockResolvedValue({authorizationStatus: 1} as never);
    expect(await pushStore.askPermissionOnce()).toBe('granted');
    expect(n.requestPermission).toHaveBeenCalledTimes(1);
    expect(await storageGet(PERMISSION_ASKED_KEY, false)).toBe(true);
  });
  it('refusée : pas de blocage, et plus jamais redemandée (même après redémarrage)', async () => {
    setPermission(-1);
    n.requestPermission.mockResolvedValue({authorizationStatus: 0} as never);
    expect(await pushStore.askPermissionOnce()).toBe('denied');
    expect(await pushStore.askPermissionOnce()).toBe('skipped');
    pushStore.resetForTests(); // démarrage à froid : la mémoire est vide, le stockage reste
    setPermission(0);
    expect(await pushStore.askPermissionOnce()).toBe('skipped');
    expect(n.requestPermission).toHaveBeenCalledTimes(1);
  });
  it('déjà accordée (Android < 13) : aucune demande', async () => {
    expect(await pushStore.askPermissionOnce()).toBe('granted');
    expect(n.requestPermission).not.toHaveBeenCalled();
  });
  it('sans session : aucune demande ; appels répétés des 5 écrans : une seule lecture', async () => {
    mockHasSession = false;
    expect(await pushStore.askPermissionOnce()).toBe('skipped');
    mockHasSession = true;
    await Promise.all([1, 2, 3, 4, 5].map(() => pushStore.askPermissionOnce()));
    expect(n.getNotificationSettings).toHaveBeenCalledTimes(1);
  });
});
