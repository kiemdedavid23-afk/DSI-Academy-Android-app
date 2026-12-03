/** Rangée horizontale de cartes sous un titre de section (site : ContentRail). */

import React from 'react';
import {ActivityIndicator, FlatList, Pressable, View, StyleSheet} from 'react-native';
import type {Content} from '@core/utils/contentDisplay';
import {Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {HOUSE_VISUALS, type HouseId} from '@shared/houses/houseVisuals';
import {isRecent} from '../logic/recent';
import {ContentCard} from './ContentCard';

/** Largeur d'une carte dans la rangée, selon le format (site : --rail-w). */
export const RAIL_WIDTH = {book: 140, video: 250, course: 250, audio: 150} as const;

export type ContentRailProps = {
  title: string;
  houseId: HouseId;
  items: Content[];
  categoryName?: (item: Content) => string | null;
  onOpen: (item: Content) => void;
  /** Lien « Voir tout → » à droite du titre (absent = pas de lien). */
  onSeeAll?: () => void;
  /** Fin de rangée atteinte : demande la suite (curseur). Absent = rangée figée. */
  onEndReached?: () => void;
  /** Suite en cours de chargement : un indicateur s'affiche au bout de la rangée. */
  loadingMore?: boolean;
  /** Marge horizontale de la rangée (défaut 0 : pleine largeur, comme Découvrir). */
  inset?: number;
  testID?: string;
};

export function ContentRail({
  title,
  houseId,
  items,
  categoryName,
  onOpen,
  onSeeAll,
  onEndReached,
  loadingMore,
  inset = 0,
  testID,
}: ContentRailProps) {
  const {t} = useTranslation();
  const {colors, spacing} = useTheme();
  const width = RAIL_WIDTH[HOUSE_VISUALS[houseId].kind];

  return (
    <View style={{gap: spacing.md}} testID={testID}>
      <View
        style={[styles.view1, inset > 0 ? {paddingLeft: inset, paddingRight: inset} : null]}>
        <Text variant="subtitle" accessibilityRole="header" style={styles.text1}>
          {title}
        </Text>
        {onSeeAll ? (
          <Pressable
            onPress={onSeeAll}
            accessibilityRole="button"
            testID={testID ? `${testID}-all` : undefined}
            style={[styles.pressable1, {gap: spacing.xs}]}>
            <Text variant="bodySmall" color="secondary">
              {t('content.seeAll')}
            </Text>
            <Icon name="ArrowRightIcon" size={18} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      <FlatList
        horizontal
        data={items}
        keyExtractor={item => String(item.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.flatList1, {paddingHorizontal: inset}]}
        ItemSeparatorComponent={RailSeparator}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              color={colors.bluePrimary}
              accessibilityLabel={t('content.loading')}
              style={{marginLeft: spacing.md}}
            />
          ) : undefined
        }
        renderItem={({item}) => (
          <View style={{width}}>
            <ContentCard
              item={item}
              categoryName={categoryName?.(item) ?? null}
              badge={
                isRecent(item.createdAt)
                  ? t('content.newBadge')
                  : null
              }
              onPress={onOpen}
            />
          </View>
        )}
      />
    </View>
  );
}

function RailSeparator() {
  return <View style={styles.view2} />;
}

const styles = StyleSheet.create({
  view1: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 2.5,
    paddingRight: 5,
  },
  text1: {flexShrink: 1},
  pressable1: {alignItems: 'center', flexDirection: 'row'},
  flatList1: {paddingHorizontal: 0},
  view2: {width: 13},
});
