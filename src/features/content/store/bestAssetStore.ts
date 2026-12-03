/**
 * Meilleur fichier d'un contenu (GET /content/:id/assets/best) : qualité,
 * langue et durée du fichier pour la fiche. Une œuvre composée ou une
 * formation n'a pas de fichier propre : aucun appel. Échec : rien à afficher.
 */

import {fetchBestAsset} from '@core/api/endpoints/content/assets.api';
import type {Asset, Content} from '@core/utils/contentDisplay';
import {storeRegistry} from '@shared/store';
import {createSimpleStore} from './simpleStore';

export type BestAssetState = {id: number | null; asset: Asset | null};

const INITIAL: BestAssetState = {id: null, asset: null};

export function createBestAssetStore() {
  const store = createSimpleStore<BestAssetState>(INITIAL);
  let generation = 0;

  async function load(item: Content): Promise<void> {
    generation += 1;
    const mine = generation;
    store.replace({id: item.id, asset: null});
    if (item.type === 'training' || item.partsCount > 0) {
      return;
    }
    const res = await fetchBestAsset(item.id);
    if (mine !== generation || res.kind === 'failure') {
      return;
    }
    store.replace({id: item.id, asset: res.item});
  }

  const api = {
    getState: store.getState,
    subscribe: store.subscribe,
    load,
    reset: () => {
      generation += 1;
      store.replace(INITIAL);
    },
    purge: () => api.reset(),
  };
  storeRegistry.register(api);
  return api;
}

export const contentBestAssetStore = createBestAssetStore();
