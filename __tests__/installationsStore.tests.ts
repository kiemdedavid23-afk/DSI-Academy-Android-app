import {AppState} from 'react-native';
import * as api from '@core/api/endpoints/notifications/installations.api';
import {readPushToken, watchPushTokenRefresh} from '@core/platform/pushToken';
import {storageGet, storageSet} from '@core/storage';
import {
  COALESCE_MS,
  HEARTBEAT_MS,
  INSTALLATION_ID_KEY,
  INSTALLATION_SIGNATURE_KEY,
  installationsStore,
  RETRY_AFTER_NETWORK_MS,
  RETRY_AFTER_UNAVAILABLE_MS,
  SETTLE_MS,
} from '../src/shared/store/installationsStore';
import {logoutMember} from '../src/shared/store/logoutAction';

let mockProof: string | null = 'proof.sig';
let mockUserId = 'u1';
let mockSessionListener: (() => void) | null = null;
let mockClearedListener: (() => void) | null = null;
let mockTokenListener: (() => void) | null = null;

jest.mock('@core/session', () => ({
  sessionStore: {
    getAccessProof: jest.fn(() => mockProof),
    getSession: jest.fn(() => (mockUserId ? {userId: mockUserId} : null)),
    subscribe: jest.fn((l: () => void) => {
      mockSessionListener = l;
      return jest.fn();
    }),
    onSessionCleared: jest.fn((l: () => void) => {
      mockClearedListener = l;
      return jest.fn();
    }),
    expireSession: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock('@core/api/endpoints/notifications/installations.api', () => ({
  registerInstallation: jest.fn(),
  updateInstallation: jest.fn(),
}));
jest.mock('@core/platform/pushToken', () => ({
  readPushToken: jest.fn(),
  watchPushTokenRefresh: jest.fn((l: () => void) => {
    mockTokenListener = l;
    return jest.fn();
  }),
}));
jest.mock('@core/storage', () => {
  const mem = new Map<string, unknown>();
  return {
    storageGet: jest.fn(async (k: string, fb: unknown) => (mem.has(k) ? mem.get(k) : fb)),
    storageSet: jest.fn(async (k: string, v: unknown) => {
      mem.set(k, v);
      return true;
    }),
    storageRemove: jest.fn(async (k: string) => {
      mem.delete(k);
      return true;
    }),
    __mem: mem,
  };
});

const apiMock = api as jest.Mocked<typeof api>;
const ok = {
  kind: 'success' as const,
  installation: {id: 'x', status: 'active', locale: 'fr' as const, version: null, platform: null, lastSeenAt: null},
};
const fail = (errorKind: 'conflict' | 'network' | 'unavailable' | 'unauthorized' | 'notOptional' | 'server') => ({
  kind: 'failure' as const,
  errorKind,
});

beforeEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
  installationsStore.resetForTests();
  mockProof = 'proof.sig';
  mockUserId = 'u1';
  mockSessionListener = null;
  mockClearedListener = null;
  mockTokenListener = null;
  (jest.requireMock('@core/storage').__mem as Map<string, unknown>).clear();
  (readPushToken as jest.Mock).mockResolvedValue({token: 'tok', projectId: 'p1'});
  apiMock.registerInstallation.mockResolvedValue(ok);
  apiMock.updateInstallation.mockResolvedValue(ok);
});

describe('envoi seulement si quelque chose a changé', () => {
  it('premier passage : identifiant INST-…, jeton, langue, version ; signature mémorisée', async () => {
    installationsStore.configure({getLocale: () => 'en'});
    expect(await installationsStore.runNow()).toBe('synced');
    const sent = apiMock.registerInstallation.mock.calls[0][0];
    expect(sent.installationId).toMatch(/^INST-[0-9A-F]{16}$/);
    expect(sent).toMatchObject({pushToken: 'tok', projectId: 'p1', locale: 'en'});
    expect(await storageGet(INSTALLATION_ID_KEY, null)).toBe(sent.installationId);
    expect(await storageGet(INSTALLATION_SIGNATURE_KEY, null)).toMatchObject({userId: 'u1', token: 'tok'});
  });
  it('rien de changé : aucune requête (même après un redémarrage, la signature est durable)', async () => {
    await installationsStore.runNow();
    installationsStore.resetForTests(); // simule un démarrage à froid : mémoire vide, stockage conservé
    expect(await installationsStore.runNow()).toBe('skipped');
    expect(await installationsStore.runNow()).toBe('skipped');
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
  });
  it.each([
    ['langue', () => installationsStore.configure({getLocale: () => 'en'})],
    ['jeton', () => (readPushToken as jest.Mock).mockResolvedValue({token: 'tok2', projectId: 'p1'})],
    ['compte', () => {
      mockUserId = 'u2';
    }],
  ])('%s changé : un envoi', async (_n, change) => {
    await installationsStore.runNow();
    change();
    expect(await installationsStore.runNow()).toBe('synced');
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(2);
  });
  it('rafraîchissement de sécurité : envoi à partir de 7 jours, pas avant', async () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1_000_000);
    await installationsStore.runNow();
    now.mockReturnValue(1_000_000 + HEARTBEAT_MS - 1);
    expect(await installationsStore.runNow()).toBe('skipped');
    now.mockReturnValue(1_000_000 + HEARTBEAT_MS);
    expect(await installationsStore.runNow()).toBe('synced');
    now.mockRestore();
  });
  it('sans preuve : rien envoyé ; sans jeton Firebase : envoi sans jeton', async () => {
    mockProof = null;
    expect(await installationsStore.runNow()).toBe('skipped');
    mockProof = 'proof.sig';
    (readPushToken as jest.Mock).mockResolvedValue(null);
    await installationsStore.runNow();
    expect(apiMock.registerInstallation.mock.calls[0][0]).toMatchObject({pushToken: null, projectId: null});
  });
  it('appels simultanés : une seule requête', async () => {
    await Promise.all([installationsStore.runNow(), installationsStore.runNow()]);
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
  });
});

describe('regroupement des demandes', () => {
  it('rafale de demandes ordinaires : un seul passage après 3 s', async () => {
    jest.useFakeTimers();
    installationsStore.request('foreground');
    installationsStore.request('foreground');
    installationsStore.request('launch');
    await jest.advanceTimersByTimeAsync(COALESCE_MS - 1);
    expect(apiMock.registerInstallation).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(10);
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
  });
  it('langue changée plusieurs fois de suite : un envoi, avec la dernière, après 5 s', async () => {
    jest.useFakeTimers();
    let lang: 'fr' | 'en' = 'fr';
    installationsStore.configure({getLocale: () => lang});
    await installationsStore.runNow();
    apiMock.registerInstallation.mockClear();
    lang = 'en';
    installationsStore.request('locale');
    await jest.advanceTimersByTimeAsync(2000);
    lang = 'fr';
    installationsStore.request('locale');
    lang = 'en';
    installationsStore.request('locale');
    await jest.advanceTimersByTimeAsync(SETTLE_MS + 10);
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
    expect(apiMock.registerInstallation.mock.calls[0][0].locale).toBe('en');
  });
});

describe('après un échec', () => {
  it('réseau : pas de nouvel essai avant 5 min', async () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1_000_000);
    apiMock.registerInstallation.mockResolvedValueOnce(fail('network'));
    expect(await installationsStore.runNow()).toBe('failed');
    now.mockReturnValue(1_000_000 + RETRY_AFTER_NETWORK_MS - 1);
    expect(await installationsStore.runNow()).toBe('skipped');
    now.mockReturnValue(1_000_000 + RETRY_AFTER_NETWORK_MS + 1);
    expect(await installationsStore.runNow()).toBe('synced');
    now.mockRestore();
  });
  it('429 / 503 : pas de nouvel essai avant 1 min', async () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1_000_000);
    apiMock.registerInstallation.mockResolvedValueOnce(fail('unavailable'));
    await installationsStore.runNow();
    now.mockReturnValue(1_000_000 + RETRY_AFTER_UNAVAILABLE_MS - 1);
    expect(await installationsStore.runNow()).toBe('skipped');
    now.mockReturnValue(1_000_000 + RETRY_AFTER_UNAVAILABLE_MS + 1);
    expect(await installationsStore.runNow()).toBe('synced');
    now.mockRestore();
  });
  it.each(['unauthorized', 'notOptional'] as const)(
    '%s : arrêt, plus aucune requête',
    async kind => {
      apiMock.registerInstallation.mockResolvedValueOnce(fail(kind));
      await installationsStore.runNow();
      expect(await installationsStore.runNow()).toBe('skipped');
      expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
    },
  );
  it('409 : nouvelle identité puis un seul nouvel essai', async () => {
    apiMock.registerInstallation.mockResolvedValueOnce(fail('conflict')).mockResolvedValueOnce(ok);
    expect(await installationsStore.runNow()).toBe('synced');
    const [a, b] = apiMock.registerInstallation.mock.calls.map(c => c[0].installationId);
    expect(a).not.toBe(b);
    expect(await storageGet(INSTALLATION_ID_KEY, null)).toBe(b);
    apiMock.registerInstallation.mockClear();
    apiMock.registerInstallation.mockResolvedValue(fail('conflict'));
    (jest.requireMock('@core/storage').__mem as Map<string, unknown>).delete(INSTALLATION_SIGNATURE_KEY);
    expect(await installationsStore.runNow()).toBe('failed');
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(2);
  });
});

describe('déclencheurs (start)', () => {
  const startWithSpy = () => {
    const remove = jest.fn();
    let appStateCb: (s: string) => void = () => undefined;
    const add = jest.spyOn(AppState, 'addEventListener').mockImplementation(((_e: string, cb: (s: string) => void) => {
      appStateCb = cb;
      return {remove};
    }) as never);
    const stop = installationsStore.start();
    return {stop, remove, add, appState: (s: string) => appStateCb(s)};
  };

  it('lancement : une demande ; relecture de session du même compte : aucune demande en plus', async () => {
    jest.useFakeTimers();
    const t = startWithSpy();
    mockSessionListener?.(); // hydrate / abonnement mis à jour, même compte
    mockSessionListener?.();
    await jest.advanceTimersByTimeAsync(COALESCE_MS + 10);
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
    t.stop();
    t.add.mockRestore();
  });
  it('connexion avec un autre compte : envoi ; déconnexion : aucune demande', async () => {
    jest.useFakeTimers();
    const t = startWithSpy();
    await jest.advanceTimersByTimeAsync(COALESCE_MS + 10);
    apiMock.registerInstallation.mockClear();
    mockUserId = 'u2';
    mockSessionListener?.();
    await jest.advanceTimersByTimeAsync(COALESCE_MS + 10);
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
    expect(apiMock.registerInstallation.mock.calls[0][0].installationId).toBeDefined();
    mockClearedListener?.();
    mockUserId = '';
    mockSessionListener?.();
    await jest.advanceTimersByTimeAsync(COALESCE_MS + 10);
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
    t.stop();
    t.add.mockRestore();
  });
  it('retour au premier plan sans changement : aucune requête', async () => {
    jest.useFakeTimers();
    const t = startWithSpy();
    await jest.advanceTimersByTimeAsync(COALESCE_MS + 10);
    apiMock.registerInstallation.mockClear();
    t.appState('background');
    t.appState('active');
    await jest.advanceTimersByTimeAsync(COALESCE_MS + 10);
    expect(apiMock.registerInstallation).not.toHaveBeenCalled();
    t.stop();
    t.add.mockRestore();
  });
  it('jeton renouvelé : un envoi avec le nouveau jeton après 5 s', async () => {
    jest.useFakeTimers();
    const t = startWithSpy();
    await jest.advanceTimersByTimeAsync(COALESCE_MS + 10);
    apiMock.registerInstallation.mockClear();
    (readPushToken as jest.Mock).mockResolvedValue({token: 'tok2', projectId: 'p1'});
    mockTokenListener?.();
    mockTokenListener?.();
    await jest.advanceTimersByTimeAsync(SETTLE_MS + 10);
    expect(apiMock.registerInstallation).toHaveBeenCalledTimes(1);
    expect(apiMock.registerInstallation.mock.calls[0][0].pushToken).toBe('tok2');
    t.stop();
    t.add.mockRestore();
  });
  it('idempotent et se débranche', () => {
    const t = startWithSpy();
    expect(installationsStore.start()).toBe(t.stop);
    expect(watchPushTokenRefresh).toHaveBeenCalledTimes(1);
    t.stop();
    expect(t.remove).toHaveBeenCalled();
    t.add.mockRestore();
  });
});

describe('révocation et déconnexion', () => {
  it("PATCH revoked avec l'identifiant enregistré, puis la signature est oubliée", async () => {
    await installationsStore.runNow();
    const id = await storageGet(INSTALLATION_ID_KEY, null);
    expect(await installationsStore.revoke()).toBe(true);
    expect(apiMock.updateInstallation).toHaveBeenCalledWith(id, {status: 'revoked'});
    expect(await storageGet(INSTALLATION_SIGNATURE_KEY, null)).toBeNull();
    // même compte qui se reconnecte : l'appareil est réenregistré
    expect(await installationsStore.runNow()).toBe('synced');
  });
  it('sans identifiant ou sans preuve : rien', async () => {
    expect(await installationsStore.revoke()).toBe(false);
    await installationsStore.runNow();
    mockProof = null;
    expect(await installationsStore.revoke()).toBe(false);
    expect(apiMock.updateInstallation).not.toHaveBeenCalled();
  });
  it('logoutMember révoque AVANT de terminer la session', async () => {
    const {sessionStore} = jest.requireMock('@core/session');
    const order: string[] = [];
    apiMock.updateInstallation.mockImplementation(async () => {
      order.push('revoke');
      return ok;
    });
    sessionStore.expireSession.mockImplementation(async () => {
      order.push('expire');
    });
    await storageSet(INSTALLATION_ID_KEY, 'INST-1');
    await logoutMember();
    expect(order).toEqual(['revoke', 'expire']);
    expect(sessionStore.expireSession).toHaveBeenCalledWith('loggedOut');
  });
  it('logoutMember termine la session même si la révocation traîne (3 s)', async () => {
    jest.useFakeTimers();
    const {sessionStore} = jest.requireMock('@core/session');
    await storageSet(INSTALLATION_ID_KEY, 'INST-1');
    apiMock.updateInstallation.mockReturnValue(new Promise(() => undefined));
    const p = logoutMember();
    await jest.advanceTimersByTimeAsync(3100);
    await p;
    expect(sessionStore.expireSession).toHaveBeenCalledWith('loggedOut');
  });
});
