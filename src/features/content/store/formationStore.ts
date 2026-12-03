/**
 * Formation : programme (parties de l'œuvre, sinon arbre de composants) et progression par module.
 * La progression de chaque module vient des lecteurs (progressStore, par id de
 * module) ; la formation n'enregistre que son propre pourcentage pour « Reprendre ».
 */

import {fetchComponentTree} from '@core/api/endpoints/content/composition.api';
import {fetchParts, fetchPartsTree} from '@core/api/endpoints/content/parts.api';
import type {ContentErrorKind} from '@core/utils/contentDisplay';
import {continueStore, progressStore, storeRegistry} from '@shared/store';
import {flattenParts, flattenProgram, modulesOf, programDuration, summarize, type ProgramItem} from '../logic/formationTree';
import {createSimpleStore} from './simpleStore';

export type FormationState = {
  id: number | null;
  title: string;
  /** Maison de la rangée « Reprendre » (formations par défaut). */
  house: string;
  status: 'idle' | 'loading' | 'success' | 'error';
  items: ProgramItem[];
  /** Durée totale du programme en secondes (minimum si !durationComplete), null si inconnue. */
  totalSeconds: number | null;
  durationComplete: boolean;
  progress: Record<number, number>;
  errorKind: ContentErrorKind | null;
};

const INITIAL: FormationState = {
  id: null,
  title: '',
  house: 'formations',
  status: 'idle',
  items: [],
  totalSeconds: null,
  durationComplete: true,
  progress: {},
  errorKind: null,
};

export function createFormationStore() {
  const store = createSimpleStore<FormationState>(INITIAL);
  let generation = 0;

  async function refreshProgress(): Promise<void> {
    const mine = generation;
    const {id, title, house, items} = store.getState();
    if (id === null) {
      return;
    }
    const modules = modulesOf(items);
    const values = await Promise.all(modules.map(m => progressStore.get(m.contentId)));
    if (mine !== generation) {
      return;
    }
    const progress: Record<number, number> = {};
    modules.forEach((m, i) => {
      progress[m.contentId] = values[i] ?? 0;
    });
    store.setState({progress});
    const sum = summarize(items, progress);
    if (sum.started) {
      await progressStore.save(id, sum.percent);
      await continueStore.set({id: String(id), house, title, path: '', progress: sum.percent});
    }
  }

  async function load(id: number, title: string, house = 'formations'): Promise<void> {
    generation += 1;
    const mine = generation;
    store.replace({...INITIAL, id, title, house, status: 'loading'});
    // Worker v1.2 : le programme vient des parties de l'œuvre. Si le contenu
    // n'est pas une œuvre composée (ou Worker v1), repli sur les composants.
    let parts = await fetchPartsTree(id);
    // Arbre en panne (serveur, réseau) : la liste des parties directes suffit pour afficher un programme.
    if (
      parts.kind === 'failure' &&
      (parts.errorKind === 'server' || parts.errorKind === 'network' || parts.errorKind === 'unavailable')
    ) {
      parts = await fetchParts(id);
    }
    if (mine !== generation) {
      return;
    }
    if (
      parts.kind === 'success' &&
      parts.overview.isWork &&
      parts.overview.items.length > 0
    ) {
      const ov = parts.overview;
      store.setState({
        status: 'success',
        items: flattenParts(ov.items),
        // Total calculé par le Worker (parties sans durée comprises).
        totalSeconds: ov.totalDurationSeconds !== null && ov.totalDurationSeconds > 0 ? ov.totalDurationSeconds : null,
        durationComplete: ov.durationComplete,
      });
      await refreshProgress();
      return;
    }
    const res = await fetchComponentTree(id);
    if (mine !== generation) {
      return;
    }
    if (res.kind === 'failure') {
      store.setState({status: 'error', errorKind: res.errorKind});
      return;
    }
    const items = flattenProgram(res.tree);
    const total = programDuration(items);
    store.setState({status: 'success', items, totalSeconds: total.seconds, durationComplete: total.complete});
    await refreshProgress();
  }

  const api = {
    getState: store.getState,
    subscribe: store.subscribe,
    load,
    refreshProgress,
    reset: () => {
      generation += 1;
      store.replace(INITIAL);
    },
    purge: () => api.reset(),
  };
  storeRegistry.register(api);
  return api;
}

export const formationStore = createFormationStore();
