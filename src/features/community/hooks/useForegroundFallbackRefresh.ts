import {useEffect, useRef} from 'react';
import {AppState} from 'react-native';
import {realtimeStore} from '../store/realtimeStore';

/** Laisse à la connexion en direct le temps de s'ouvrir avant de juger qu'elle ne viendra pas. */
export const FOREGROUND_FALLBACK_DELAY_MS = 3_000;

/**
 * Repli sobre, sans boucle : au retour au premier plan, si la connexion en
 * direct n'est toujours pas ouverte après 3 s (coupée, bloquée, arrêtée),
 * l'écran relit ses données une fois. Quand elle est ouverte, la
 * resynchronisation (§8.6.6) a déjà tout rattrapé : rien à faire.
 */
export function useForegroundFallbackRefresh(refresh: () => void, enabled = true) {
  const saved = useRef(refresh);
  useEffect(() => {
    saved.current = refresh;
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const sub = AppState.addEventListener('change', next => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (next !== 'active') {
        return;
      }
      timer = setTimeout(() => {
        timer = null;
        if (!realtimeStore.getState().connected) {
          saved.current();
        }
      }, FOREGROUND_FALLBACK_DELAY_MS);
    });
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      sub.remove();
    };
  }, [enabled]);
}
