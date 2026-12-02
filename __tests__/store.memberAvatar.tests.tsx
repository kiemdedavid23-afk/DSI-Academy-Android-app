import React from 'react';
import {act, create} from 'react-test-renderer';
import * as meApi from '@core/api/endpoints/community/me.api';
import * as storage from '@core/storage';
import {sessionStore} from '@core/session';
import {communityMeStore} from '../src/shared/store/communityMeStore';
import {
  AVATAR_CACHE_KEY,
  AVATAR_EXPIRY_MARGIN_MS,
  ensureMemberAvatar,
  getMemberAvatarUrls,
  isMemberAvatarExpiring,
  resetMemberAvatarGuard,
  resetMemberAvatarMemory,
  useMemberAvatar,
} from '../src/shared/store/memberAvatar';
import withProfile from '../contracts/community/me.withProfile.json';

jest.mock('@core/session', () => ({
  sessionStore: {
    getAccessProof: jest.fn(() => 'proof.sig'),
    getSession: jest.fn(() => ({subscriptionActive: true, userId: 'u1'})),
    onSessionCleared: jest.fn(() => () => {}),
    expireSession: jest.fn(),
  },
}));
jest.mock('@core/storage', () => {
  const mem = new Map<string, unknown>();
  return {
    __mem: mem,
    storageGet: jest.fn(async (k: string, fallback: unknown) =>
      mem.has(k) ? JSON.parse(JSON.stringify(mem.get(k))) : fallback,
    ),
    storageSet: jest.fn(async (k: string, v: unknown) => {
      mem.set(k, v);
      return true;
    }),
    storageRemove: jest.fn(async (k: string) => {
      mem.delete(k);
      return true;
    }),
  };
});
jest.mock('@core/api/endpoints/community/profile.api', () => ({
  createCommunityProfile: jest.fn(),
  updateCommunityProfile: jest.fn(),
  updateCommunityPseudonym: jest.fn(),
  uploadCommunityAvatar: jest.fn(),
  deleteCommunityAvatar: jest.fn(),
}));
jest.mock('@core/api/endpoints/community/me.api', () => ({
  fetchCommunityMe: jest.fn(),
}));
jest.mock('@core/platform/pickAvatar', () => ({pickAvatar: jest.fn()}));

const api = meApi as jest.Mocked<typeof meApi>;
const mem = (storage as unknown as {__mem: Map<string, unknown>}).__mem;
const getSession = sessionStore.getSession as jest.Mock;
// Écouteurs de fin de session enregistrés à l'import (registre des stores + cache photo).
const clearedListeners = (sessionStore.onSessionCleared as jest.Mock).mock.calls.map(
  c => c[0] as () => void,
);
const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;

function me(avatar: {url: string | null; thumb?: string | null; expiresAt?: number | null}) {
  const base = withProfile.data.profile as Record<string, unknown>;
  return {
    kind: 'success' as const,
    me: {
      userId: 'DSI-1',
      needsProfile: false,
      communityStatus: 'ACTIVE',
      profile: {
        ...base,
        avatarUrl: avatar.url,
        avatarThumbUrl: avatar.thumb ?? null,
        avatarUrlExpiresAt: avatar.expiresAt ?? null,
      },
    } as never,
  };
}

function cached(over: Partial<Record<string, unknown>> = {}) {
  return {
    owner: 'u1',
    avatarUrl: 'https://x/cache',
    avatarThumbUrl: 'https://x/cache-t',
    expiresAt: NOW + 6 * HOUR,
    ...over,
  };
}

const tick = () =>
  act(async () => {
    for (let i = 0; i < 12; i += 1) {
      await Promise.resolve();
    }
  });

async function ensure(now = NOW) {
  await act(async () => {
    await ensureMemberAvatar(now);
  });
  await tick();
}

beforeEach(() => {
  jest.clearAllMocks();
  mem.clear();
  getSession.mockReturnValue({subscriptionActive: true, userId: 'u1'});
  communityMeStore.reset();
  resetMemberAvatarMemory();
  resetMemberAvatarGuard();
});

describe('photo du membre : une seule origine', () => {
  it('sans profil ni photo : aucune adresse', () => {
    expect(getMemberAvatarUrls(NOW)).toEqual({avatarUrl: null, avatarThumbUrl: null});
  });

  it('jamais chargé : une seule requête, même demandée deux fois', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', thumb: 'https://x/t', expiresAt: NOW + HOUR}));
    await act(async () => {
      await Promise.all([ensureMemberAvatar(NOW), ensureMemberAvatar(NOW)]);
    });
    await tick();
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(getMemberAvatarUrls(NOW)).toEqual({avatarUrl: 'https://x/a', avatarThumbUrl: 'https://x/t'});
  });

  it('la miniature se replie sur la grande image', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', thumb: null}));
    await ensure();
    expect(getMemberAvatarUrls(NOW).avatarThumbUrl).toBe('https://x/a');
  });

  it('adresse encore valide : gardée en mémoire, aucune nouvelle requête', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', expiresAt: NOW + 6 * HOUR}));
    await ensure();
    await ensure(NOW + 10 * 60_000);
    await ensure(NOW + 3 * HOUR);
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
  });

  it('adresse bientôt expirée : une requête de renouvellement, puis plus rien', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', expiresAt: NOW + AVATAR_EXPIRY_MARGIN_MS - 1}));
    await ensure();
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(isMemberAvatarExpiring(NOW)).toBe(true);

    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/b', expiresAt: NOW + 6 * HOUR}));
    await ensure(NOW + 1000);
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(2);
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBe('https://x/b');
    await ensure(NOW + 2000);
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(2);
  });

  it('jamais de boucle si le Worker renvoie une adresse qui expire aussitôt', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', expiresAt: NOW + 1000}));
    await ensure();
    await ensure(NOW + 1000);
    await ensure(NOW + 2000);
    await ensure(NOW + 3000);
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(2);
  });

  it('expiration en secondes tolérée', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', expiresAt: Math.floor((NOW + 6 * HOUR) / 1000)}));
    await ensure();
    expect(isMemberAvatarExpiring(NOW)).toBe(false);
  });

  it('erreur du Worker : pas de relance automatique, initiales', async () => {
    api.fetchCommunityMe.mockResolvedValue({
      kind: 'failure',
      errorKind: 'network',
      status: 0,
      code: null,
      field: null,
      retryAfterSeconds: null,
    } as never);
    await ensure();
    await ensure(NOW + 10_000);
    await ensure(NOW + 20_000);
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBeNull();
  });

  it('profil sans photo : aucune adresse, pas de renouvellement', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: null}));
    await ensure();
    await ensure(NOW + 1000);
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBeNull();
  });
});

describe('cache persistant sur l\'appareil', () => {
  it('écrit la photo avec son expiration quand le Worker la donne', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', thumb: 'https://x/t', expiresAt: NOW + 6 * HOUR}));
    await ensure();
    expect(mem.get(AVATAR_CACHE_KEY)).toEqual({
      owner: 'u1',
      avatarUrl: 'https://x/a',
      avatarThumbUrl: 'https://x/t',
      expiresAt: NOW + 6 * HOUR,
    });
  });

  it('sans date d\'expiration du Worker : rien n\'est écrit sur l\'appareil', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', expiresAt: null}));
    await ensure();
    expect(mem.has(AVATAR_CACHE_KEY)).toBe(false);
  });

  it('redémarrage avec cache valide : photo immédiate, zéro requête', async () => {
    mem.set(AVATAR_CACHE_KEY, cached());
    await ensure();
    expect(api.fetchCommunityMe).not.toHaveBeenCalled();
    expect(getMemberAvatarUrls(NOW)).toEqual({avatarUrl: 'https://x/cache', avatarThumbUrl: 'https://x/cache-t'});
  });

  it('fermer puis rouvrir : la première session écrit, la seconde ne demande rien', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', thumb: 'https://x/t', expiresAt: NOW + 6 * HOUR}));
    await ensure();
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);

    // « Redémarrage » : la mémoire repart de zéro, l'appareil garde le cache.
    communityMeStore.reset();
    resetMemberAvatarMemory();
    await ensure(NOW + HOUR);
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(getMemberAvatarUrls(NOW + HOUR).avatarThumbUrl).toBe('https://x/t');
  });

  it('cache bientôt expiré : oublié et renouvelé par une requête', async () => {
    mem.set(AVATAR_CACHE_KEY, cached({expiresAt: NOW + AVATAR_EXPIRY_MARGIN_MS - 1}));
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/new', expiresAt: NOW + 6 * HOUR}));
    await ensure();
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBe('https://x/new');
    expect((mem.get(AVATAR_CACHE_KEY) as {avatarUrl: string}).avatarUrl).toBe('https://x/new');
  });

  it('une adresse expirée n\'est jamais affichée', () => {
    mem.set(AVATAR_CACHE_KEY, cached({expiresAt: NOW - 1}));
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBeNull();
  });

  it('cache d\'un autre membre : ignoré et effacé', async () => {
    mem.set(AVATAR_CACHE_KEY, cached({owner: 'autre'}));
    api.fetchCommunityMe.mockResolvedValue(me({url: null}));
    await ensure();
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBeNull();
    expect(mem.has(AVATAR_CACHE_KEY)).toBe(false);
  });

  it('sans session : le cache n\'est pas lu', async () => {
    getSession.mockReturnValue(null);
    mem.set(AVATAR_CACHE_KEY, cached());
    api.fetchCommunityMe.mockResolvedValue(me({url: null}));
    await ensure();
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBeNull();
  });

  it('cache illisible : ignoré, une requête', async () => {
    mem.set(AVATAR_CACHE_KEY, {n: 'importe quoi'});
    api.fetchCommunityMe.mockResolvedValue(me({url: null}));
    await ensure();
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
  });

  it('photo supprimée côté Worker : le cache est effacé', async () => {
    api.fetchCommunityMe.mockResolvedValueOnce(me({url: 'https://x/a', expiresAt: NOW + 6 * HOUR}));
    await ensure();
    expect(mem.has(AVATAR_CACHE_KEY)).toBe(true);
    api.fetchCommunityMe.mockResolvedValue(me({url: null}));
    await act(async () => {
      await communityMeStore.load({force: true});
    });
    await tick();
    expect(mem.has(AVATAR_CACHE_KEY)).toBe(false);
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBeNull();
  });

  it('déconnexion : mémoire et appareil sont vidés', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', expiresAt: NOW + 6 * HOUR}));
    await ensure();
    expect(mem.has(AVATAR_CACHE_KEY)).toBe(true);
    act(() => {
      clearedListeners.forEach(listener => listener());
    });
    await tick();
    expect(mem.has(AVATAR_CACHE_KEY)).toBe(false);
    expect(getMemberAvatarUrls(NOW).avatarUrl).toBeNull();
  });
});

describe('useMemberAvatar', () => {
  function Probe({active, out}: {active: boolean; out: {current: string | null}}) {
    const {avatarThumbUrl} = useMemberAvatar(active);
    out.current = avatarThumbUrl;
    return null;
  }

  it('inactif : lit la mémoire sans rien demander', async () => {
    const out = {current: null as string | null};
    await act(async () => {
      create(<Probe active={false} out={out} />);
    });
    await tick();
    expect(api.fetchCommunityMe).not.toHaveBeenCalled();
  });

  it('deux écrans actifs : une seule requête, la même photo pour les deux', async () => {
    api.fetchCommunityMe.mockResolvedValue(me({url: 'https://x/a', thumb: 'https://x/t', expiresAt: Date.now() + 6 * HOUR}));
    const a = {current: null as string | null};
    const b = {current: null as string | null};
    await act(async () => {
      create(
        <>
          <Probe active out={a} />
          <Probe active out={b} />
        </>,
      );
    });
    await tick();
    expect(api.fetchCommunityMe).toHaveBeenCalledTimes(1);
    expect(a.current).toBe('https://x/t');
    expect(b.current).toBe('https://x/t');
  });

  it('au démarrage avec cache valide : la photo apparaît sans requête', async () => {
    mem.set(AVATAR_CACHE_KEY, cached({expiresAt: Date.now() + 6 * HOUR}));
    const out = {current: null as string | null};
    await act(async () => {
      create(<Probe active out={out} />);
    });
    await tick();
    expect(api.fetchCommunityMe).not.toHaveBeenCalled();
    expect(out.current).toBe('https://x/cache-t');
  });
});
