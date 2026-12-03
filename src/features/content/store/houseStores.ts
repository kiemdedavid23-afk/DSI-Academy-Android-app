/** Stores de découverte par maison : Bibliothèque (livres), Audio, Vidéos. */

import {createCatalogueStore, libraryCatalogueStore} from './catalogueStore';
import {createCategoriesStore, libraryCategoriesStore} from './categoriesStore';
import {createCategoryBrowseStore} from './categoryBrowseStore';
import {createCategoryTreeStore, libraryCategoryTreeStore} from './categoryTreeStore';
import {createCoversStore} from './coversStore';
import {createSearchStore, librarySearchStore} from './searchStore';

export type DiscoverHouse = 'library' | 'audio' | 'videos' | 'formations';

export const HOUSE_STORES = {
  library: {
    catalogue: libraryCatalogueStore,
    categories: libraryCategoriesStore,
    tree: libraryCategoryTreeStore,
    browse: createCategoryBrowseStore('book'),
    covers: createCoversStore('book'),
    search: librarySearchStore,
  },
  audio: {
    catalogue: createCatalogueStore('audio'),
    categories: createCategoriesStore('audio'),
    tree: createCategoryTreeStore('audio'),
    browse: createCategoryBrowseStore('audio'),
    covers: createCoversStore('audio'),
    search: createSearchStore('audio'),
  },
  videos: {
    catalogue: createCatalogueStore('video'),
    categories: createCategoriesStore('video'),
    tree: createCategoryTreeStore('video'),
    browse: createCategoryBrowseStore('video'),
    covers: createCoversStore('video'),
    search: createSearchStore('video'),
  },
  formations: {
    catalogue: createCatalogueStore('training'),
    categories: createCategoriesStore('training'),
    tree: createCategoryTreeStore('training'),
    browse: createCategoryBrowseStore('training'),
    covers: createCoversStore('training'),
    search: createSearchStore('training'),
  },
} as const;
