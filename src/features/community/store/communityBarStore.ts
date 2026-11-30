/**
 * Barre du bas masquée ou non dans la Communauté (choix du membre, par l'interrupteur du bord gauche).
 * Stocké sur l'appareil seulement. Dans une discussion, la barre est toujours absente : ce réglage
 * n'y change rien.
 */

import {useEffect, useSyncExternalStore} from 'react';
import {storageGet, storageSet} from '@core/storage';

const STORAGE_KEY = 'dsi_community_bar_hidden';

let hidden = false;
let hydrated = false;
let hydrating: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach(l => l());
}

export const communityBarStore = {
  get: (): boolean => hidden,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** Lit le stockage une seule fois ; un choix fait avant la fin de la lecture est conservé. */
  hydrate(): Promise<void> {
    if (hydrated) {
      return Promise.resolve();
    }
    if (!hydrating) {
      hydrating = storageGet<unknown>(STORAGE_KEY, false).then(stored => {
        if (!hydrated) {
          hidden = stored === true;
          hydrated = true;
          emit();
        }
      });
    }
    return hydrating;
  },
  async toggle(): Promise<void> {
    hydrated = true;
    hidden = !hidden;
    emit();
    await storageSet(STORAGE_KEY, hidden);
  },
};

/** Vrai si le membre a masqué la barre du bas dans la Communauté. */
export function useCommunityBarHidden(): boolean {
  const value = useSyncExternalStore(communityBarStore.subscribe, communityBarStore.get, communityBarStore.get);
  useEffect(() => {
    communityBarStore.hydrate();
  }, []);
  return value;
}
