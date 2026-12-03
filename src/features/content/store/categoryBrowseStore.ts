/**
 * Navigation dans une catégorie (Explorer) : sous-catégories directes + SEULS
 * contenus directs, obtenus en UN appel (GET /content/categories/:id/browse).
 * Les pages suivantes se demandent par curseur, en mode exact (jamais les
 * contenus des sous-catégories : on les voit en entrant dans la sous-catégorie).
 * Worker plus ancien (route absente : 404 NOT_FOUND) : repli sur l'arbre déjà
 * connu pour les cartes et sur GET /content en mode exact pour les contenus.
 */

import {invalidateCache} from '@core/cache/diskCache';
import {
  fetchCatalogue,
  fetchCategoryBrowse,
  fetchCategoryTree,
} from '@core/api/endpoints/content/catalogue.api';
import type {
  CatalogueCursor,
  CategoryNode,
  Content,
  ContentErrorKind,
  ContentType,
} from '@core/utils/contentDisplay';
import {storeRegistry} from '@shared/store';
import {findNode, sortByName} from '../logic/categoryTree';
import {CATALOGUE_PAGE_SIZE, type CatalogueStatus} from './catalogueStore';
import {createSimpleStore} from './simpleStore';

export type CategoryBrowseState = {
  type: ContentType;
  /** null : aucune catégorie ouverte. */
  categoryId: number | null;
  subcategories: CategoryNode[];
  items: Content[];
  nextCursor: CatalogueCursor | null;
  status: CatalogueStatus;
  loadingMore: boolean;
  errorKind: ContentErrorKind | null;
  /** Code du Worker (ex. CATEGORY_NOT_FOUND) de la dernière erreur. */
  errorCode: string | null;
};

function initialState(type: ContentType): CategoryBrowseState {
  return {
    type,
    categoryId: null,
    subcategories: [],
    items: [],
    nextCursor: null,
    status: 'idle',
    loadingMore: false,
    errorKind: null,
    errorCode: null,
  };
}

function appendUnique(current: Content[], more: Content[]): Content[] {
  const seen = new Set(current.map(c => c.id));
  return current.concat(more.filter(c => !seen.has(c.id)));
}

export function createCategoryBrowseStore(type: ContentType) {
  const store = createSimpleStore<CategoryBrowseState>(initialState(type));
  // Une réponse arrivée après un changement de catégorie / un reset est ignorée.
  let generation = 0;

  async function loadFirst(categoryId: number): Promise<void> {
    generation += 1;
    const mine = generation;
    store.replace({...initialState(type), categoryId, status: 'loading'});
    const res = await fetchCategoryBrowse({type, categoryId, limit: CATALOGUE_PAGE_SIZE});
    if (mine !== generation) {
      return;
    }
    if (res.kind === 'success') {
      store.setState({
        status: 'success',
        subcategories: sortByName(res.subcategories),
        items: res.items,
        nextCursor: res.nextCursor,
      });
      return;
    }
    if (res.errorKind === 'notFound' && res.code === 'NOT_FOUND') {
      // Worker sans la route : cartes depuis l'arbre, contenus directs en mode exact.
      const [tree, page] = await Promise.all([
        fetchCategoryTree(type),
        fetchCatalogue({type, categoryId, exactCategory: true, limit: CATALOGUE_PAGE_SIZE}),
      ]);
      if (mine !== generation) {
        return;
      }
      if (page.kind === 'failure') {
        store.setState({status: 'error', errorKind: page.errorKind, errorCode: page.code});
        return;
      }
      const node = tree.kind === 'success' ? findNode(tree.items, categoryId) : null;
      store.setState({
        status: 'success',
        subcategories: sortByName(node ? node.children : []),
        items: page.items,
        nextCursor: page.nextCursor,
      });
      return;
    }
    store.setState({status: 'error', errorKind: res.errorKind, errorCode: res.code});
  }

  async function loadMore(): Promise<void> {
    const s = store.getState();
    if (s.categoryId === null || s.status !== 'success' || s.loadingMore || !s.nextCursor) {
      return;
    }
    const mine = generation;
    store.setState({loadingMore: true});
    const res = await fetchCatalogue({
      type,
      categoryId: s.categoryId,
      exactCategory: true,
      limit: CATALOGUE_PAGE_SIZE,
      cursor: s.nextCursor,
    });
    if (mine !== generation) {
      return;
    }
    if (res.kind === 'failure') {
      // On garde ce qui est affiché ; la suite peut être redemandée.
      store.setState({loadingMore: false});
      return;
    }
    store.setState({
      loadingMore: false,
      items: appendUnique(store.getState().items, res.items),
      nextCursor: res.nextCursor,
    });
  }

  const api = {
    getState: store.getState,
    subscribe: store.subscribe,
    /**
     * Ouvre une catégorie (null : on revient à la liste des catégories principales,
     * sans aucun appel). Sans effet si cette catégorie est déjà affichée ou en chargement.
     */
    open: async (categoryId: number | null, opts?: {force?: boolean}): Promise<void> => {
      if (categoryId === null) {
        api.reset();
        return;
      }
      const s = store.getState();
      if (
        !opts?.force &&
        s.categoryId === categoryId &&
        (s.status === 'success' || s.status === 'loading')
      ) {
        return;
      }
      if (opts?.force) {
        await invalidateCache([`browse:${type}:${categoryId}:`]);
      }
      await loadFirst(categoryId);
    },
    loadMore,
    reset: () => {
      generation += 1;
      store.replace(initialState(type));
    },
    purge: () => api.reset(),
  };
  storeRegistry.register(api);
  return api;
}

export type CategoryBrowseStore = ReturnType<typeof createCategoryBrowseStore>;
