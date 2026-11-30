/**
 * Temps réel Communauté (B2) : branche le client WebSocket (`@core/network`)
 * sur les stores. Aucune interrogation périodique (rapport 1.12.0, §8.6).
 *
 * - Un événement `message.created` est rangé dans la discussion ouverte et
 *   met à jour l'aperçu de la liste des conversations.
 * - Un événement `support.message` est rangé dans le fil Support.
 * - Les événements d'appel (`call.*`) sont remis tels quels aux abonnés
 *   (la Partie D les traitera).
 * - À CHAQUE ouverture de la connexion : resynchronisation (§8.6.6), car le
 *   WebSocket ne garantit pas la remise.
 * - La connexion n'existe qu'au premier plan, avec une session (§8.6.5).
 */

import {AppState, type AppStateStatus} from 'react-native';
import {createStore} from 'zustand/vanilla';
import {mapChatMessage} from '@core/api/endpoints/community/conversations.mapper';
import type {ChatMessage} from '@core/api/endpoints/community/conversations.types';
import {mapSupportMessage} from '@core/api/endpoints/community/support.mapper';
import type {SupportMessage} from '@core/api/endpoints/community/support.types';
import {resolveRealtimeUrl} from '@core/config/serviceRegistry';
import {
  createRealtimeClient,
  isRateLimited,
  probeRealtimeAccess,
  REALTIME_PATH,
  type RealtimeClient,
  type RealtimeEvent,
  type RealtimeStatus,
  type RealtimeStopReason,
} from '@core/network';
import {sessionStore} from '@core/session';
import {storeRegistry} from '@shared/store';
import {chatStore} from './chatStore';
import {
  communityNotificationsStore,
  markConversationRead,
  markSupportRead,
} from './communityNotificationsStore';
import {applyIncomingMessage, conversationsStore} from './conversationsStore';
import {supportStore} from './supportStore';

/** Au plus une relecture de la liste des conversations toutes les 5 s sur événement. */
export const LIST_RELOAD_MIN_INTERVAL_MS = 5_000;
/**
 * Le Worker crée une ligne de notification par message : la relire donne le
 * compteur de non lus. Au plus une relecture toutes les 5 s (la dernière est
 * toujours faite, avec un léger retard).
 */
export const NOTIFICATIONS_RELOAD_MIN_INTERVAL_MS = 5_000;
/** Mémoire des derniers événements, pour le dédoublonnage. */
export const SEEN_EVENTS_MAX = 500;

export type RealtimeState = {
  status: RealtimeStatus;
  stopReason: RealtimeStopReason | null;
  /** Vrai quand la connexion est ouverte. Sinon l'app se repose sur la relecture à l'ouverture des écrans. */
  connected: boolean;
};

export type CallEvent = RealtimeEvent & {
  type: 'call.incoming' | 'call.joined' | 'call.connected' | 'call.ended';
};

/** Ce dont le store a besoin des autres stores (injectable en test). */
export type RealtimePorts = {
  chat: {
    receive: (conversationId: string, message: ChatMessage) => boolean;
    catchUp: (conversationId: string) => Promise<void>;
  };
  support: {
    receive: (message: SupportMessage) => boolean;
    catchUp: () => Promise<void>;
  };
  conversations: {
    applyIncoming: (conversationId: string, message: ChatMessage) => boolean;
    reload: () => void;
  };
  notifications: {
    reload: () => Promise<void>;
    markConversationRead: (conversationId: string) => Promise<void>;
    markSupportRead: () => Promise<void>;
  };
  lifecycle: {
    isForeground: () => boolean;
    hasProof: () => boolean;
    onForegroundChange: (listener: () => void) => () => void;
    onSessionChange: (listener: () => void) => () => void;
  };
  now?: () => number;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

export function createRealtimeStore(client: RealtimeClient, ports: RealtimePorts) {
  const now = ports.now ?? Date.now;
  const state = createStore<RealtimeState>(() => ({
    status: 'idle',
    stopReason: null,
    connected: false,
  }));

  let activeChatId: string | null = null;
  let supportOpen = false;
  let lastListReloadAt = -Infinity;
  let lastNotificationsAt = -Infinity;
  let notificationsTimer: ReturnType<typeof setTimeout> | null = null;
  let markChatPending = false;
  let markSupportPending = false;
  let unbindLifecycle: (() => void) | null = null;
  const seen = new Set<string>();
  const callListeners = new Set<(event: CallEvent) => void>();
  const resyncListeners = new Set<() => void>();

  function alreadySeen(event: RealtimeEvent): boolean {
    const key = `${event.type}:${event.id}`;
    if (seen.has(key)) {
      return true;
    }
    seen.add(key);
    if (seen.size > SEEN_EVENTS_MAX) {
      const oldest = seen.values().next().value;
      if (oldest !== undefined) {
        seen.delete(oldest);
      }
    }
    return false;
  }

  function reloadListThrottled() {
    const t = now();
    if (t - lastListReloadAt < LIST_RELOAD_MIN_INTERVAL_MS) {
      return;
    }
    lastListReloadAt = t;
    ports.conversations.reload();
  }

  /**
   * Relit les notifications (compteur de non lus). Ce qui arrive dans la
   * discussion ou le Support actuellement affiché est aussitôt marqué lu :
   * le membre le voit déjà.
   */
  function scheduleNotificationsRefresh(markChat: boolean, markSupport: boolean) {
    markChatPending = markChatPending || markChat;
    markSupportPending = markSupportPending || markSupport;
    if (notificationsTimer) {
      return;
    }
    const wait = Math.max(0, lastNotificationsAt + NOTIFICATIONS_RELOAD_MIN_INTERVAL_MS - now());
    notificationsTimer = setTimeout(() => {
      notificationsTimer = null;
      lastNotificationsAt = now();
      const chatId = markChatPending ? activeChatId : null;
      const support = markSupportPending && supportOpen;
      markChatPending = false;
      markSupportPending = false;
      void (async () => {
        try {
          await ports.notifications.reload();
          if (chatId) {
            await ports.notifications.markConversationRead(chatId);
          }
          if (support) {
            await ports.notifications.markSupportRead();
          }
        } catch {
          // silencieux : la prochaine relecture reprendra
        }
      })();
    }, wait);
  }

  function onMessageCreated(event: RealtimeEvent) {
    const conversationId =
      typeof event.data.conversationId === 'string' ? event.data.conversationId : null;
    const message = mapChatMessage(event.data.message);
    if (!conversationId || !message) {
      return; // trame mal formée : ignorée, la resynchronisation rattrapera
    }
    ports.chat.receive(conversationId, message);
    if (!ports.conversations.applyIncoming(conversationId, message)) {
      // Conversation inconnue de la liste (nouvelle) ou liste non chargée.
      reloadListThrottled();
    }
    scheduleNotificationsRefresh(conversationId === activeChatId, false);
  }

  function onSupportMessage(event: RealtimeEvent) {
    const message = isRecord(event.data) ? mapSupportMessage(event.data.message) : null;
    if (message) {
      ports.support.receive(message);
      scheduleNotificationsRefresh(false, supportOpen);
    }
  }

  function handleEvent(event: RealtimeEvent) {
    if (alreadySeen(event)) {
      return;
    }
    switch (event.type) {
      case 'message.created':
        onMessageCreated(event);
        return;
      case 'support.message':
        onSupportMessage(event);
        return;
      default:
        callListeners.forEach(l => {
          try {
            l(event as CallEvent);
          } catch {
            // un abonné défaillant ne bloque pas les autres
          }
        });
    }
  }

  /** Resynchronisation obligatoire à chaque ouverture (§8.6.6), dans l'ordre du rapport. */
  function resync() {
    lastListReloadAt = now();
    ports.conversations.reload();
    if (activeChatId) {
      void ports.chat.catchUp(activeChatId);
    }
    if (supportOpen) {
      void ports.support.catchUp();
    }
    scheduleNotificationsRefresh(activeChatId !== null, supportOpen);
    resyncListeners.forEach(l => {
      try {
        l();
      } catch {
        // idem
      }
    });
  }

  client.subscribe({
    onStatus: (status, reason) => {
      state.setState({
        status,
        stopReason: status === 'stopped' ? reason ?? null : null,
        connected: status === 'open',
      });
    },
    onEvent: handleEvent,
    onOpen: resync,
  });

  /** Connexion voulue : premier plan + preuve d'accès. */
  function shouldRun(): boolean {
    return ports.lifecycle.isForeground() && ports.lifecycle.hasProof();
  }

  function sync() {
    if (shouldRun()) {
      client.start();
    } else {
      client.stop();
    }
  }

  /**
   * Garde la connexion en phase avec l'app : ouverte au premier plan avec une
   * session, fermée en arrière-plan (le push prend le relais) et à la
   * déconnexion. À appeler une fois ; renvoie la fonction d'arrêt.
   */
  function bindLifecycle(): () => void {
    const offForeground = ports.lifecycle.onForegroundChange(sync);
    const offSession = ports.lifecycle.onSessionChange(sync);
    sync();
    return () => {
      offForeground();
      offSession();
      client.stop();
    };
  }

  const realtimeApi = {
    getState: () => state.getState(),
    subscribe: (listener: () => void) => state.subscribe(listener),

    /** Démarre la connexion si les conditions sont réunies (premier plan, preuve). */
    start: sync,
    stop: () => client.stop(),

    bindLifecycle,

    /**
     * Branche le cycle de vie une seule fois par session (appel répété sans
     * effet). La connexion reste ouverte tant que l'app est au premier plan,
     * y compris hors de la Communauté (sinon plus de push ni de direct).
     */
    ensureLifecycle(): void {
      if (!unbindLifecycle) {
        unbindLifecycle = bindLifecycle();
      }
    },

    /** Discussion actuellement affichée (rattrapée à chaque ouverture), `null` à la fermeture. */
    setActiveChat(conversationId: string | null) {
      activeChatId = conversationId;
    },
    /** Quitte la discussion `conversationId` ; sans effet si une autre est déjà affichée. */
    releaseActiveChat(conversationId: string) {
      if (activeChatId === conversationId) {
        activeChatId = null;
      }
    },
    /** Écran Support affiché ou non. */
    setSupportOpen(open: boolean) {
      supportOpen = open;
    },

    /** La discussion `conversationId` est-elle affichée ? (pas de bannière en double au premier plan) */
    isChatOpen(conversationId: string | undefined): boolean {
      return conversationId !== undefined && activeChatId === conversationId;
    },
    /** L'écran Support est-il affiché ? */
    isSupportOpen(): boolean {
      return supportOpen;
    },

    /** Événements d'appel (Partie D). Dédoublonnés par `id` (`<callId>:<type>`). */
    subscribeCalls(listener: (event: CallEvent) => void): () => void {
      callListeners.add(listener);
      return () => {
        callListeners.delete(listener);
      };
    },
    /** Signal « connexion (ré)ouverte » : permet de relire l'état d'un appel affiché (Partie D). */
    subscribeResync(listener: () => void): () => void {
      resyncListeners.add(listener);
      return () => {
        resyncListeners.delete(listener);
      };
    },

    reset() {
      unbindLifecycle?.();
      unbindLifecycle = null;
      client.stop();
      activeChatId = null;
      supportOpen = false;
      seen.clear();
      lastListReloadAt = -Infinity;
      lastNotificationsAt = -Infinity;
      if (notificationsTimer) {
        clearTimeout(notificationsTimer);
        notificationsTimer = null;
      }
      markChatPending = false;
      markSupportPending = false;
    },
  };
  return realtimeApi;
}

// --- Instance de l'application ---------------------------------------------

type ProofRenewer = () => Promise<string | null>;

/**
 * Renouvellement de la preuve d'accès auprès du Worker Paiement. À brancher
 * quand la route est connue de l'app ; sans cela, la connexion s'arrête
 * (`proof_rejected`) à l'expiration de la preuve et l'app reste utilisable en HTTP.
 */
let proofRenewer: ProofRenewer = async () => null;
export function configureRealtimeProofRenewer(renewer: ProofRenewer): void {
  proofRenewer = renewer;
}

const isForeground = () => AppState.currentState === 'active';

const client = createRealtimeClient({
  getUrl: () => resolveRealtimeUrl('community', REALTIME_PATH),
  getProof: () => sessionStore.getAccessProof(),
  renewProof: () => proofRenewer(),
  probe: probeRealtimeAccess,
  isForeground,
});

export const realtimeStore = createRealtimeStore(client, {
  chat: {receive: chatStore.receive, catchUp: chatStore.catchUp},
  support: {receive: supportStore.receive, catchUp: supportStore.catchUp},
  conversations: {
    applyIncoming: applyIncomingMessage,
    reload: () => {
      void conversationsStore.load({force: true});
    },
  },
  lifecycle: {
    isForeground,
    hasProof: () => sessionStore.hasSession() && !!sessionStore.getAccessProof(),
    onForegroundChange: listener => {
      const sub = AppState.addEventListener('change', (_next: AppStateStatus) => listener());
      return () => sub.remove();
    },
    onSessionChange: listener => sessionStore.subscribe(listener),
  },
  notifications: {
    reload: async () => {
      if (!isRateLimited('community')) {
        await communityNotificationsStore.load({force: true});
      }
    },
    markConversationRead,
    markSupportRead,
  },
});

storeRegistry.register({reset: realtimeStore.reset});
