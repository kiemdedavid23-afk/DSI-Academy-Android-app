/**
 * Actualisation des catégories d'une maison (liste à plat + arbre + pages de navigation).
 * Le cache disque est retiré pour CE type seulement, puis les deux stores
 * rechargent : un déplacement ou une désactivation faite par l'administrateur
 * se voit tout de suite, sans vider tout le catalogue.
 */

import {invalidateCache} from '@core/cache/diskCache';
import type {ContentType} from '@core/utils/contentDisplay';
import {HOUSE_STORES, type DiscoverHouse} from './houseStores';

const TYPE_OF_HOUSE: Record<DiscoverHouse, ContentType> = {
  library: 'book',
  audio: 'audio',
  videos: 'video',
  formations: 'training',
};

export async function refreshHouseCategories(house: DiscoverHouse): Promise<void> {
  const type = TYPE_OF_HOUSE[house];
  await invalidateCache([`categories:${type}`, `categoryTree:${type}`, `browse:${type}:`]);
  const stores = HOUSE_STORES[house];
  await Promise.all([stores.categories.load({force: true}), stores.tree.load({force: true})]);
}
