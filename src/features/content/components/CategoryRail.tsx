/**
 * Rangée horizontale de cartes de sous-catégories (défile de côté), même
 * largeur de carte que les rangées de contenus de la maison.
 */

import React from 'react';
import {FlatList, View} from 'react-native';
import {useTheme} from '@shared/designsystem';
import {HOUSE_VISUALS, type HouseId} from '@shared/houses/houseVisuals';
import type {CategoryNode} from '@core/utils/contentDisplay';
import {CategoryCard} from './CategoryCard';
import {RAIL_WIDTH} from './ContentRail';

export type CategoryRailProps = {
  categories: CategoryNode[];
  houseId: HouseId;
  onSelect: (id: number) => void;
};

function CategoryRailSeparator() {
  const {spacing} = useTheme();
  return <View style={{width: spacing.md}} />;
}

export function CategoryRail({categories, houseId, onSelect}: CategoryRailProps) {
  const {spacing} = useTheme();
  const width = RAIL_WIDTH[HOUSE_VISUALS[houseId].kind];
  return (
    <FlatList
      horizontal
      data={categories}
      keyExtractor={c => String(c.id)}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{paddingHorizontal: spacing.xl}}
      ItemSeparatorComponent={CategoryRailSeparator}
      renderItem={({item}) => (
        <CategoryCard category={item} houseId={houseId} width={width} onPress={onSelect} />
      )}
      testID="category-rail"
    />
  );
}
