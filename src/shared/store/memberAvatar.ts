/**
 * Photo du membre connecté : une seule origine, partout, avec cache persistant.
 *
 * Origine : le profil communautaire (GET /api/community/me), tenu par
 * communityMeStore. Ce module n'ouvre aucun appel réseau de son côté : il décide
 * seulement QUAND demander à communityMeStore, et c'est la seule porte d'entrée
 * pour les écrans qui affichent la photo (tiroir, paramètres, …).
 *
 * Règles :
 * - une seule requête sert tous les écrans (communityMeStore dédoublonne) ;
 * - les adresses sont gardées en mémoire ET sur l'appareil (AsyncStorage) jusqu'à
 *   leur expiration (avatarUrlExpiresAt, donnée par le Worker) : fermer puis rouvrir
 *   l'app ne refait aucune requête tant que l'adresse est valide, et la photo
 *   s'affiche dès l'ouverture, sans attendre le réseau ;
 * - une nouvelle requête n'est faite que si (1) aucune adresse valide n'est connue,
 *   (2) l'adresse expire dans moins d'une minute (au plus une fois par minute),
 *   ou (3) l'image ne se charge plus (refreshAfterImageError, une fois par minute) ;
 * - sans date d'expiration fournie par le Worker, rien n'est écrit sur l'appareil
 *   (on ne sait pas combien de temps l'adresse reste valable) ;
 * - après une erreur du Worker (abonnement inactif, réseau…), aucune relance
 *   automatique : les initiales restent affichées ;
 * - le cache est lié au membre (identifiant de session) et effacé à la
 *   déconnexion ou à la fin de session (R-SEC-4) ; il est aussi effacé quand le
 *   Worker annonce que la photo a été supprimée.
 *
 * Sécurité : les adresses sont signées et temporaires (pas de jeton de session).
 * Elles passent par le stockage non sensible, comme les autres caches locaux.
 */

import {useCallback, useEffect, useSyncExternalStore} from 'react';
import {storageGet, storageRemove, storageSet} from '@core/storage';
import {sessionStore} from '@core/session';
import {communityMeStore} from './communityMeStore';
import {refreshAfterImageError} from './communityProfileActions';

/** On redemande l'adresse un peu avant son expiration. */
export const AVATAR_EXPIRY_MARGIN_MS = 60_000;

/** Clé du cache persistant (un seul membre à la fois). */
export const AVATAR_CACHE_KEY = 'dsi_member_avatar';

export type MemberAvatarUrls = {
  /** Image 512 px (héros, grandes tailles) ou null. */
  avatarUrl: string | null;
  /** Miniature 96 px (tiroir, listes), repli sur la grande image, ou null. */
  avatarThumbUrl: string | null;
};

type CachedAvatar = {
  /** Identifiant de session du membre propriétaire du cache. */
  owner: string;
  avatarUrl: string;
  avatarThumbUrl: string;
  /** Millisecondes (époque Unix). */
  expiresAt: number;
};

const NO_AVATAR: MemberAvatarUrls = Object.freeze({
  avatarUrl: null,
  avatarThumbUrl: null,
});

/** L'expiration vient du Worker en millisecondes ; on tolère des secondes. */
function expiryToMs(value: number): number {
  return value < 1e12 ? value * 1000 : value;
}

function currentOwner(): string | null {
  const session = sessionStore.getSession();
  if (!session) {
    return null;
  }
  return String(session.userId ?? '');
}

function sanitize(raw: unknown): CachedAvatar | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const e = raw as Partial<CachedAvatar>;
  if (
    typeof e.owner !== 'string' ||
    typeof e.avatarUrl !== 'string' ||
    !e.avatarUrl ||
    typeof e.avatarThumbUrl !== 'string' ||
    typeof e.expiresAt !== 'number'
  ) {
    return null;
  }
  return {
    owner: e.owner,
    avatarUrl: e.avatarUrl,
    avatarThumbUrl: e.avatarThumbUrl || e.avatarUrl,
    expiresAt: e.expiresAt,
  };
}

/* ------------------------------------------------------------------ */
/* Cache persistant, relu en mémoire                                    */
/* ------------------------------------------------------------------ */

type Persisted = {entry: CachedAvatar | null};

let persisted: Persisted = {entry: null};
let hydration: Promise<void> | null = null;
let generation = 0;
const persistedListeners = new Set<() => void>();

function setPersisted(entry: CachedAvatar | null): void {
  persisted = {entry};
  persistedListeners.forEach(listener => listener());
}

function subscribePersisted(listener: () => void): () => void {
  persistedListeners.add(listener);
  return () => {
    persistedListeners.delete(listener);
  };
}

function getPersisted(): Persisted {
  return persisted;
}

/** Lit le cache de l'appareil une seule fois par session. */
function hydrate(now: number): Promise<void> {
  if (hydration) {
    return hydration;
  }
  const startedIn = generation;
  hydration = (async () => {
    const owner = currentOwner();
    if (owner === null) {
      return;
    }
    const entry = sanitize(await storageGet<unknown>(AVATAR_CACHE_KEY, null));
    if (startedIn !== generation) {
      return;
    }
    if (!entry) {
      return;
    }
    if (entry.owner !== owner || expiryToMs(entry.expiresAt) - now <= AVATAR_EXPIRY_MARGIN_MS) {
      // Autre membre, ou adresse expirée / sur le point de l'être : on l'oublie.
      await storageRemove(AVATAR_CACHE_KEY);
      return;
    }
    setPersisted({...entry, expiresAt: expiryToMs(entry.expiresAt)});
  })();
  return hydration;
}

/** Fin de session : mémoire et appareil sont vidés. */
function clearAll(): void {
  generation += 1;
  hydration = null;
  lastExpiryRefreshAt = 0;
  lastSignature = '';
  setPersisted(null);
  storageRemove(AVATAR_CACHE_KEY).catch(() => {});
}

/** Remet la mémoire à zéro sans toucher à l'appareil : simule un redémarrage (tests). */
export function resetMemberAvatarMemory(): void {
  generation += 1;
  hydration = null;
  lastExpiryRefreshAt = 0;
  lastSignature = '';
  setPersisted(null);
}

let lastExpiryRefreshAt = 0;

/** Remet à zéro le garde-fou de renouvellement (tests). */
export function resetMemberAvatarGuard(): void {
  lastExpiryRefreshAt = 0;
}

/* ------------------------------------------------------------------ */
/* Écriture : tout ce que dit le Worker passe ici                        */
/* ------------------------------------------------------------------ */

let lastSignature = '';

function syncCacheFromStore(): void {
  const {status, data} = communityMeStore.getState();
  if (status !== 'success' || !data) {
    return;
  }
  const profile = data.profile;
  if (!profile || !profile.avatarUrl) {
    // Pas de photo (ou photo supprimée) : on n'en garde aucune trace.
    if (lastSignature !== 'none') {
      lastSignature = 'none';
      setPersisted(null);
      storageRemove(AVATAR_CACHE_KEY).catch(() => {});
    }
    return;
  }
  if (profile.avatarUrlExpiresAt == null) {
    // Durée de validité inconnue : on ne persiste rien.
    return;
  }
  const expiresAt = expiryToMs(profile.avatarUrlExpiresAt);
  const signature = `${profile.avatarUrl}|${expiresAt}`;
  if (signature === lastSignature) {
    return;
  }
  lastSignature = signature;
  const owner = currentOwner();
  if (owner === null) {
    return;
  }
  const entry: CachedAvatar = {
    owner,
    avatarUrl: profile.avatarUrl,
    avatarThumbUrl: profile.avatarThumbUrl ?? profile.avatarUrl,
    expiresAt,
  };
  setPersisted(entry);
  storageSet(AVATAR_CACHE_KEY, entry).catch(() => {});
}

communityMeStore.subscribe(() => {
  syncCacheFromStore();
});
sessionStore.onSessionCleared(clearAll);

/* ------------------------------------------------------------------ */
/* Lecture                                                              */
/* ------------------------------------------------------------------ */

/** Adresses de la photo (mémoire du profil, sinon cache de l'appareil). Aucun appel réseau. */
export function getMemberAvatarUrls(now: number = Date.now()): MemberAvatarUrls {
  const data = communityMeStore.getState().data;
  if (data) {
    const profile = data.profile;
    if (!profile || !profile.avatarUrl) {
      return NO_AVATAR;
    }
    return {
      avatarUrl: profile.avatarUrl,
      avatarThumbUrl: profile.avatarThumbUrl ?? profile.avatarUrl,
    };
  }
  const entry = persisted.entry;
  if (entry && entry.expiresAt > now) {
    return {avatarUrl: entry.avatarUrl, avatarThumbUrl: entry.avatarThumbUrl};
  }
  return NO_AVATAR;
}

/** Vrai si l'adresse connue est expirée ou sur le point de l'être. */
export function isMemberAvatarExpiring(now: number = Date.now()): boolean {
  const data = communityMeStore.getState().data;
  if (data) {
    const profile = data.profile;
    if (!profile || !profile.avatarUrl || profile.avatarUrlExpiresAt == null) {
      return false;
    }
    return expiryToMs(profile.avatarUrlExpiresAt) - now < AVATAR_EXPIRY_MARGIN_MS;
  }
  const entry = persisted.entry;
  return Boolean(entry) && (entry as CachedAvatar).expiresAt - now < AVATAR_EXPIRY_MARGIN_MS;
}

function refreshIfExpiring(now: number): void {
  if (
    communityMeStore.getState().status === 'success' &&
    isMemberAvatarExpiring(now) &&
    now - lastExpiryRefreshAt >= AVATAR_EXPIRY_MARGIN_MS
  ) {
    // Au plus un rafraîchissement par minute : jamais de boucle si le Worker
    // renvoyait une adresse qui expire aussitôt.
    lastExpiryRefreshAt = now;
    // invalidate + load : rafraîchissement en arrière-plan, la photo actuelle
    // reste affichée pendant l'appel (pas de clignotement).
    communityMeStore.invalidate();
    communityMeStore.load().catch(() => {});
  }
}

/**
 * Demande la photo seulement si c'est nécessaire (voir les règles en tête de
 * fichier). Sans effet si une requête est déjà en cours ou si la photo est valide.
 */
export async function ensureMemberAvatar(now: number = Date.now()): Promise<void> {
  const {status} = communityMeStore.getState();
  if (status === 'loading') {
    return;
  }
  if (status === 'idle') {
    // Pas encore de profil en mémoire : le cache de l'appareil peut suffire.
    await hydrate(now);
    if (communityMeStore.getState().status !== 'idle') {
      refreshIfExpiring(now);
      return;
    }
    const entry = persisted.entry;
    if (entry && entry.expiresAt - now > AVATAR_EXPIRY_MARGIN_MS) {
      return;
    }
    communityMeStore.load().catch(() => {});
    return;
  }
  refreshIfExpiring(now);
  // status === 'error' : pas de relance automatique.
}

/**
 * Photo du membre pour un écran. `active` à false : l'écran n'est pas visible,
 * on lit la mémoire sans rien demander.
 */
export function useMemberAvatar(active: boolean = true): MemberAvatarUrls & {
  onImageError: () => void;
} {
  const state = useSyncExternalStore(
    cb => communityMeStore.subscribe(() => cb()),
    () => communityMeStore.getState(),
    () => communityMeStore.getState(),
  );
  const cache = useSyncExternalStore(subscribePersisted, getPersisted, getPersisted);

  useEffect(() => {
    if (active) {
      ensureMemberAvatar().catch(() => {});
    }
  }, [active, state.status, state.updatedAt, cache]);

  const onImageError = useCallback(() => {
    refreshAfterImageError();
  }, []);

  const urls = getMemberAvatarUrls();
  return {
    avatarUrl: urls.avatarUrl,
    avatarThumbUrl: urls.avatarThumbUrl,
    onImageError,
  };
}
