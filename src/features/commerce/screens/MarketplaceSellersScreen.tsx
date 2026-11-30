/**
 * Vendeurs Marketplace (site : MpSellersPage) : les boutiques approuvées.
 * La candidature vendeur est une option décidée après L9a : aucun bouton ici.
 */

import React, {useEffect, useSyncExternalStore} from 'react';
import {FlatList, Pressable, View, StyleSheet} from 'react-native';
import {
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  Text,
  useTheme,
} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {ProductCover} from '../components/ProductCover';
import {commerceErrorKey} from '../logic/errorKey';
import {MARKETPLACE_STORES} from '../store/marketplaceStores';
import type {MarketplaceSeller} from '../store/commerceTypes';

export type MarketplaceSellersScreenProps = {
  onOpenSeller: (seller: MarketplaceSeller) => void;
};

export function MarketplaceSellersScreen({onOpenSeller}: MarketplaceSellersScreenProps) {
  const store = MARKETPLACE_STORES.sellers;
  const {t} = useTranslation();
  const {colors, spacing, radii, glass, touch} = useTheme();
  const state = useSyncExternalStore(store.subscribe, store.getState);

  useEffect(() => {
    store.load();
  }, [store]);

  let empty: React.ReactNode = null;
  if (state.sellers.length === 0) {
    if (state.status === 'idle' || state.status === 'loading') {
      empty = <LoadingState accessibilityLabel={t('content.loading')} />;
    } else if (state.status === 'error') {
      empty = (
        <ErrorState
          message={t(commerceErrorKey(state.errorKind))}
          retryLabel={t('common.retry')}
          onRetry={() => { store.load({force: true}); }}
          testID="marketplace-sellers-error"
        />
      );
    } else {
      empty = (
        <EmptyState
          title={t('mp.sellersPage.emptyTitle')}
          message={t('mp.sellersPage.emptyHint')}
          testID="marketplace-sellers-empty"
        />
      );
    }
  }

  return (
    <FlatList
      style={[styles.flatList1, {backgroundColor: colors.bgApp}]}
      testID="screen-marketplace-sellers"
      data={state.sellers}
      keyExtractor={s => s.memberId}
      contentContainerStyle={{
        gap: spacing.md,
        paddingBottom: spacing.xxxl,
        paddingHorizontal: spacing.xl,
      }}
      ListHeaderComponent={
        <Text
          variant="title"
          accessibilityRole="header"
          style={{paddingBottom: spacing.sm, paddingTop: spacing.xl}}>
          {t('mp.sellersTitle')}
        </Text>
      }
      ListEmptyComponent={empty ?? undefined}
      renderItem={({item}) => (
        <Pressable
          onPress={() => onOpenSeller(item)}
          accessibilityRole="button"
          accessibilityLabel={item.storeName}
          testID={`seller-card-${item.memberId}`}
          style={[
            styles.pressable1,
            {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg, gap: spacing.md, minHeight: touch.min, padding: spacing.md},
          ]}>
          <View style={styles.view1}>
            <ProductCover coverUrl={null} title={item.storeName} aspect={1} initialVariant="title" />
          </View>
          <View style={styles.view2}>
            <Text variant="cardTitle" numberOfLines={1}>
              {item.storeName}
            </Text>
            {item.bio ? (
              <Text variant="bodySmall" color="secondary" numberOfLines={2}>
                {item.bio}
              </Text>
            ) : null}
            <Text variant="caption" color="secondary">
              {t('mp.sellersPage.count', {count: item.productsCount})}
              {item.rating !== null
                ? ` · ${t('commerce.sellerRating', {value: item.rating.toFixed(1)})}`
                : ''}
            </Text>
          </View>
          <Icon name="ChevronRightIcon" size={20} color={colors.textSecondary} />
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  flatList1: {flex: 1},
  pressable1: {alignItems: 'center', borderWidth: 1, flexDirection: 'row'},
  view1: {width: 60},
  view2: {flex: 1, gap: 3},
});
