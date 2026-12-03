/**
 * Voisins d'un module (GET /content/:id/navigation?scope=work) : sert quand le
 * programme de la formation n'est pas chargé dans formationStore (module
 * rouvert directement, par « Reprendre » par exemple). L'ordre est celui de
 * lecture de toute l'œuvre ; le Worker donne aussi le rang et le total.
 */

import {fetchNavigation} from '@core/api/endpoints/content/parts.api';
import {storeRegistry} from '@shared/store';
import {moduleFromNeighbor, type ProgramModule} from '../logic/formationTree';
import {createSimpleStore} from './simpleStore';

export type NeighborsState = {
  id: number | null;
  prev: ProgramModule | null;
  next: ProgramModule | null;
  index: number | null;
  total: number | null;
};

const INITIAL: NeighborsState = {id: null, prev: null, next: null, index: null, total: null};

export function createNeighborsStore() {
  const store = createSimpleStore<NeighborsState>(INITIAL);
  let generation = 0;

  async function load(contentId: number): Promise<void> {
    if (store.getState().id === contentId) {
      return;
    }
    generation += 1;
    const mine = generation;
    store.replace({...INITIAL, id: contentId});
    const res = await fetchNavigation(contentId, 'work');
    if (mine !== generation || res.kind === 'failure') {
      // 404 NOT_A_PART : le contenu n'est pas un module, pas de barre.
      return;
    }
    const nav = res.navigation;
    store.replace({
      id: contentId,
      prev: moduleFromNeighbor(nav.previous),
      next: moduleFromNeighbor(nav.next),
      index: nav.index > 0 ? nav.index : null,
      total: nav.total > 0 ? nav.total : null,
    });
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

export const moduleNeighborsStore = createNeighborsStore();
