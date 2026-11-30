/**
 * Installation de l'appareil auprès du Worker Notifications (C1, v2).
 *
 * Règle : on ne parle au Worker que si quelque chose a changé.
 * L'app garde la « signature » du dernier envoi réussi (compte, appareil,
 * jeton, langue, version). Lire le jeton Firebase est local : on compare
 * d'abord, on n'envoie que s'il y a une différence, ou si le dernier envoi
 * date de 7 jours ou plus (garde l'appareil « récemment vu » côté Worker).
 *
 * Tous les déclencheurs passent par `request(raison)` (un seul point d'entrée,
 * regroupement des rafales). Jamais d'envoi à intervalle, par écran, ni sur un
 * simple changement de session. Aucune donnée de jeton n'est journalisée.
 * Le push n'est pas désactivable : aucun `pushEnabled`.
 */

import {AppState, type AppStateStatus} from 'react-native';
import {
  registerInstallation,
  updateInstallation,
} from '@core/api/endpoints/notifications/installations.api';
import type {
  InstallationFailureKind,
  InstallationLocale,
} from '@core/api/endpoints/notifications/installations.types';
import {APPLICATION_ID, APP_VERSION} from '@core/config/appInfo';
import {
  readPushToken,
  watchPushTokenRefresh,
} from '@core/platform/pushToken';
import {sessionStore} from '@core/session';
import {storageGet, storageRemove, storageSet} from '@core/storage';

export const INSTALLATION_ID_KEY = 'installation_id';
export const INSTALLATION_SIGNATURE_KEY = 'installation_signature';

/** Rafraîchissement de sécurité : un envoi au moins tous les 7 jours. */
export const HEARTBEAT_MS = 7 * 24 * 60 * 60 * 1000;
/** Regroupement des déclencheurs ordinaires. */
export const COALESCE_MS = 3_000;
/** Jeton renouvelé ou langue changée : on attend la fin d'une éventuelle rafale. */
export const SETTLE_MS = 5_000;
/** Après un échec réseau : pas de nouvel essai avant 5 min. */
export const RETRY_AFTER_NETWORK_MS = 5 * 60 * 1000;
/** Après 429 / 503 : pas de nouvel essai avant 1 min. */
export const RETRY_AFTER_UNAVAILABLE_MS = 60 * 1000;

export type SyncReason =
  | 'launch'
  | 'login'
  | 'foreground'
  | 'tokenRefresh'
  | 'locale';
export type SyncOutcome = 'synced' | 'skipped' | 'failed';

type Signature = {
  userId: string;
  installationId: string;
  token: string;
  projectId: string;
  locale: InstallationLocale;
  version: string;
  at: number;
};

let getLocale: () => InstallationLocale = () => 'fr';
let timer: ReturnType<typeof setTimeout> | null = null;
let inflight: Promise<SyncOutcome> | null = null;
let blockedUntil = 0;
/** Arrêt de la session en cours (401/403) ou refus PUSH_NOT_OPTIONAL. */
let halted = false;
let observedUserId: string | null = null;
let stopStart: (() => void) | null = null;

function hex16(): string {
  let out = '';
  for (let i = 0; i < 16; i += 1) {
    out += Math.floor(Math.random() * 16).toString(16);
  }
  return out.toUpperCase();
}

async function loadId(create: boolean): Promise<string | null> {
  const stored = await storageGet<string | null>(INSTALLATION_ID_KEY, null);
  if (stored) {
    return stored;
  }
  if (!create) {
    return null;
  }
  const id = `INST-${hex16()}`;
  await storageSet(INSTALLATION_ID_KEY, id);
  return id;
}

function differs(last: Signature | null, next: Omit<Signature, 'at'>): boolean {
  return (
    last === null ||
    last.userId !== next.userId ||
    last.installationId !== next.installationId ||
    last.token !== next.token ||
    last.projectId !== next.projectId ||
    last.locale !== next.locale ||
    last.version !== next.version
  );
}

function block(kind: InstallationFailureKind, now: number): void {
  if (kind === 'network' || kind === 'server') {
    blockedUntil = now + RETRY_AFTER_NETWORK_MS;
  } else if (kind === 'unavailable') {
    blockedUntil = now + RETRY_AFTER_UNAVAILABLE_MS;
  } else if (kind === 'unauthorized' || kind === 'notOptional') {
    // 401/403 : rien avant une nouvelle session. PUSH_NOT_OPTIONAL : bug de programmation.
    halted = true;
  }
}

async function run(): Promise<SyncOutcome> {
  if (halted || !sessionStore.getAccessProof()) {
    return 'skipped';
  }
  if (Date.now() < blockedUntil) {
    return 'skipped';
  }
  let id = await loadId(true);
  if (!id) {
    return 'failed';
  }
  const push = await readPushToken();
  const next = {
    userId: sessionStore.getSession()?.userId ?? '',
    installationId: id,
    token: push?.token ?? '',
    projectId: push?.projectId ?? '',
    locale: getLocale(),
    version: APP_VERSION,
  };
  const last = await storageGet<Signature | null>(
    INSTALLATION_SIGNATURE_KEY,
    null,
  );
  const now = Date.now();
  if (!differs(last, next) && last && now - last.at < HEARTBEAT_MS) {
    return 'skipped';
  }

  const send = (installationId: string) =>
    registerInstallation({
      installationId,
      applicationId: APPLICATION_ID,
      version: next.version,
      locale: next.locale,
      pushToken: push?.token ?? null,
      projectId: push?.projectId ?? null,
    });

  let result = await send(id);
  if (result.kind === 'failure' && result.errorKind === 'conflict') {
    // Installation déjà liée à un autre membre : nouvelle identité, un seul nouvel essai.
    id = `INST-${hex16()}`;
    await storageSet(INSTALLATION_ID_KEY, id);
    next.installationId = id;
    result = await send(id);
  }
  if (result.kind === 'success') {
    blockedUntil = 0;
    await storageSet(INSTALLATION_SIGNATURE_KEY, {...next, at: Date.now()});
    return 'synced';
  }
  block(result.errorKind, Date.now());
  return 'failed';
}

function runOnce(): Promise<SyncOutcome> {
  if (inflight) {
    return inflight;
  }
  inflight = run()
    .catch((): SyncOutcome => 'failed')
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function clearTimer(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

export const installationsStore = {
  /** La langue vient des préférences (injectée par l'app, R-LAY-3). */
  configure(ports: {getLocale: () => InstallationLocale}): void {
    getLocale = ports.getLocale;
  },

  /**
   * Point d'entrée unique. Les demandes rapprochées sont regroupées : un seul
   * passage a lieu, après un court délai. Le passage ne contacte le Worker que
   * si la signature a changé ou si le dernier envoi date de 7 jours ou plus.
   */
  request(reason: SyncReason): void {
    const delay =
      reason === 'tokenRefresh' || reason === 'locale' ? SETTLE_MS : COALESCE_MS;
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      void runOnce();
    }, delay);
  },

  /** Passage immédiat, sans regroupement (tests, ou besoin explicite). */
  runNow(): Promise<SyncOutcome> {
    clearTimer();
    return runOnce();
  },

  /**
   * Passe l'appareil en `revoked`. À appeler AVANT la fin de session (la
   * preuve d'accès est nécessaire). Sans preuve ou sans identifiant : rien.
   * Succès : la signature est oubliée, le prochain compte ou la prochaine
   * connexion réenregistre l'appareil.
   */
  async revoke(): Promise<boolean> {
    try {
      clearTimer();
      if (!sessionStore.getAccessProof()) {
        return false;
      }
      const id = await loadId(false);
      if (!id) {
        return false;
      }
      const r = await updateInstallation(id, {status: 'revoked'});
      const done =
        r.kind === 'success' ||
        (r.kind === 'failure' && r.errorKind === 'notFound');
      if (done) {
        await storageRemove(INSTALLATION_SIGNATURE_KEY);
      }
      return done;
    } catch {
      return false;
    }
  },

  /**
   * Branche les déclencheurs. Idempotent.
   * - connexion : seulement quand un compte DIFFÉRENT apparaît (pas sur
   *   un renouvellement d'abonnement ni sur la relecture de session) ;
   * - premier plan et lancement : comparaison locale, requête seulement si utile ;
   * - jeton renouvelé : demande (après 5 s).
   */
  start(): () => void {
    if (stopStart) {
      return stopStart;
    }
    observedUserId = sessionStore.getSession()?.userId || null;
    const unsubSession = sessionStore.subscribe(() => {
      const uid = sessionStore.getSession()?.userId || null;
      if (uid && uid !== observedUserId) {
        observedUserId = uid;
        halted = false;
        blockedUntil = 0;
        installationsStore.request('login');
      } else if (!uid) {
        observedUserId = null;
      }
    });
    const unsubCleared = sessionStore.onSessionCleared(() => {
      observedUserId = null;
      halted = false;
      blockedUntil = 0;
      clearTimer();
    });
    const appStateSub = AppState.addEventListener(
      'change',
      (next: AppStateStatus) => {
        if (next === 'active') {
          installationsStore.request('foreground');
        }
      },
    );
    const unsubToken = watchPushTokenRefresh(() => {
      installationsStore.request('tokenRefresh');
    });
    installationsStore.request('launch');
    stopStart = () => {
      unsubSession();
      unsubCleared();
      appStateSub.remove();
      unsubToken();
      clearTimer();
      stopStart = null;
    };
    return stopStart;
  },

  /** Tests uniquement. */
  resetForTests(): void {
    stopStart?.();
    clearTimer();
    inflight = null;
    blockedUntil = 0;
    halted = false;
    observedUserId = null;
    getLocale = () => 'fr';
  },
};
