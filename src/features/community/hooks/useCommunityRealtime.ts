import {useEffect} from 'react';
import {realtimeStore} from '../store/realtimeStore';

/**
 * Temps réel de la Communauté pour un écran.
 *
 * - Branche la connexion en direct (une seule fois par session, appel répété
 *   sans effet) : ouverte au premier plan, fermée en arrière-plan.
 * - `chatId` : discussion affichée, rattrapée à chaque (ré)ouverture.
 * - `support` : écran Support affiché, rattrapé à chaque (ré)ouverture.
 */
export function useCommunityRealtime(options: {chatId?: string; support?: boolean} = {}) {
  const {chatId, support} = options;

  useEffect(() => {
    realtimeStore.ensureLifecycle();
  }, []);

  useEffect(() => {
    if (!chatId) {
      return undefined;
    }
    realtimeStore.setActiveChat(chatId);
    return () => realtimeStore.releaseActiveChat(chatId);
  }, [chatId]);

  useEffect(() => {
    if (!support) {
      return undefined;
    }
    realtimeStore.setSupportOpen(true);
    return () => realtimeStore.setSupportOpen(false);
  }, [support]);
}
