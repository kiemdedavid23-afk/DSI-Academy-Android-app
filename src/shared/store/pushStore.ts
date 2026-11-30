/**
 * Réception des push (C2) : canaux Android, permission, affichage au premier plan.
 * Entièrement local : aucune requête vers un Worker.
 *
 * - Canaux : créés au démarrage, noms remis à jour au changement de langue.
 * - Permission : demandée UNE fois par installation, juste après la première
 *   connexion (les push ne concernent pas que la Communauté). Un refus ne
 *   bloque rien et n'est jamais redemandé ; le membre pourra l'accorder plus
 *   tard dans les réglages.
 * - Premier plan : un push « visible » est affiché par l'app ; un push de
 *   données (appels) est ignoré (Partie D). Sans session ou sans permission : rien.
 */

import {
  CHANNEL_IDS,
  ensureNotificationChannels,
  type ChannelId,
} from '@core/platform/notificationChannels';
import {
  openSystemNotificationSettings,
  readNotificationPermission,
  requestNotificationPermission,
  type NotificationPermission,
} from '@core/platform/notificationPermission';
import {classifyPush, type PushKind} from '@core/platform/pushKind';
import {
  displayVisiblePush,
  watchForegroundPush,
  type ParsedPush,
} from '@core/platform/pushMessages';
import {sessionStore} from '@core/session';
import {storageGet, storageSet} from '@core/storage';

export const PERMISSION_ASKED_KEY = 'push_permission_asked';

const identityLabels = (): Record<ChannelId, string> =>
  Object.fromEntries(CHANNEL_IDS.map(id => [id, id])) as Record<ChannelId, string>;

let getLabels: () => Record<ChannelId, string> = identityLabels;
/** L'écran concerné est-il déjà affiché ? (injecté par l'app : pas de bannière en double) */
let isViewing: (kind: PushKind, data: Record<string, string>) => boolean = () => false;
let stop: (() => void) | null = null;
let askedThisProcess = false;

export const pushStore = {
  /** Les libellés des canaux viennent de l'i18n (injectés par l'app, R-LAY-3). */
  configure(ports: {
    getLabels: () => Record<ChannelId, string>;
    isViewing?: (kind: PushKind, data: Record<string, string>) => boolean;
  }): void {
    getLabels = ports.getLabels;
    isViewing = ports.isViewing ?? (() => false);
  },

  /**
   * Crée les canaux, écoute le premier plan, et demande la permission dès
   * qu'un membre est connecté (une seule fois). Idempotent.
   */
  start(): () => void {
    if (stop) {
      return stop;
    }
    void pushStore.refreshChannels();
    const unsubscribe = watchForegroundPush(push => {
      void pushStore.handleForeground(push);
    });
    const unsubSession = sessionStore.subscribe(() => {
      void pushStore.askPermissionOnce();
    });
    void pushStore.askPermissionOnce(); // membre déjà connecté au lancement
    stop = () => {
      unsubscribe();
      unsubSession();
      stop = null;
    };
    return stop;
  },

  /** (Re)crée les 5 canaux avec les noms de la langue courante. Local, idempotent. */
  refreshChannels(): Promise<boolean> {
    return ensureNotificationChannels(getLabels());
  },

  async handleForeground(push: ParsedPush): Promise<'displayed' | 'ignored'> {
    if (push.kind !== 'visible') {
      return 'ignored'; // famille A (appels) : Partie D
    }
    if (!sessionStore.hasSession()) {
      return 'ignored';
    }
    // Discussion ou Support déjà affiché : le direct (ou la relecture) suffit, pas de bannière en double.
    if (isViewing(classifyPush({channelId: push.channelId, data: push.data}), push.data)) {
      return 'ignored';
    }
    if ((await readNotificationPermission()) !== 'granted') {
      return 'ignored';
    }
    return (await displayVisiblePush(push)) ? 'displayed' : 'ignored';
  },

  /**
   * Demande la permission une seule fois (par installation), avec un membre
   * connecté. Déjà accordée, déjà demandée ou sans session : aucune demande.
   * Appelée à chaque changement de session : après la première vérification,
   * les appels suivants ne coûtent rien.
   */
  async askPermissionOnce(): Promise<NotificationPermission | 'skipped'> {
    if (askedThisProcess || !sessionStore.hasSession()) {
      return 'skipped';
    }
    askedThisProcess = true;
    if (await storageGet<boolean>(PERMISSION_ASKED_KEY, false)) {
      return 'skipped';
    }
    if ((await readNotificationPermission()) === 'granted') {
      return 'granted';
    }
    await storageSet(PERMISSION_ASKED_KEY, true);
    return requestNotificationPermission();
  },

  /** État de la permission, lecture locale (écran de réglages). */
  readPermission(): Promise<NotificationPermission> {
    return readNotificationPermission();
  },

  /** Ouvre les réglages de notification d'Android. */
  openSystemSettings(): Promise<void> {
    return openSystemNotificationSettings();
  },

  /** Tests uniquement. */
  resetForTests(): void {
    stop?.();
    askedThisProcess = false;
    getLabels = identityLabels;
    isViewing = () => false;
  },
};
