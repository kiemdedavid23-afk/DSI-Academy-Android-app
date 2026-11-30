/**
 * Boutique d'un vendeur (site : MpSellerPage). En-tête de la boutique puis ses
 * produits. Un vendeur non approuvé répond 404 : message dédié.
 */

import React, {useEffect, useSyncExternalStore} from 'react';
import {FlatList, Image, View, StyleSheet} from 'react-native';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Text,
  useTheme,
  withAlpha,
} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {ProductCover} from '../components/ProductCover';
import {artFor} from '../logic/art';
import {ProductCard} from '../components/ProductCard';
import {commerceErrorKey} from '../logic/errorKey';
import {MARKETPLACE_STORES} from '../store/marketplaceStores';
import type {CommerceProduct, MarketplaceSeller} from '../store/commerceTypes';

const COLUMNS = 2;

export type MarketplaceSellerScreenProps = {
  memberId: string;
  /** Vendeur déjà connu (liste) : affiché sans attendre le Worker. */
  seed?: MarketplaceSeller | null;
  onOpenProduct: (product: CommerceProduct) => void;
};

export function MarketplaceSellerScreen({
  memberId,
  seed,
  onOpenProduct,
}: MarketplaceSellerScreenProps) {
  const store = MARKETPLACE_STORES.seller;
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const state = useSyncExternalStore(store.subscribe, store.getState);

  useEffect(() => {
    store.open(memberId, seed ?? null);
    // `seed` n'est lu qu'à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, memberId]);

  const mine = state.id === memberId;
  const seller = mine ? state.seller : null;
  const status = mine ? state.status : 'loading';

  if (mine && status === 'error') {
    const missing = state.errorKind === 'notFound';
    return (
      <View style={[styles.view1, {backgroundColor: colors.bgApp}]}>
        {missing ? (
          <EmptyState
            title={t('mp.sellerPage.emptyTitle')}
            message={t('mp.sellerPage.notFoundHint')}
            testID="marketplace-seller-notfound"
          />
        ) : (
          <ErrorState
            message={t(commerceErrorKey(state.errorKind))}
            retryLabel={t('common.retry')}
            onRetry={() => { store.open(memberId, null); }}
            testID="marketplace-seller-error"
          />
        )}
      </View>
    );
  }

  const products = mine ? state.products : [];

  return (
    <FlatList
      style={[styles.flatList1, {backgroundColor: colors.bgApp}]}
      testID="screen-marketplace-seller"
      data={products}
      keyExtractor={p => p.id}
      numColumns={COLUMNS}
      columnWrapperStyle={{gap: spacing.md, paddingHorizontal: spacing.xl}}
      contentContainerStyle={{gap: spacing.lg, paddingBottom: spacing.xxxl}}
      ListHeaderComponent={
        <View style={{gap: spacing.lg, padding: spacing.xl}}>
          <View
            style={[
              styles.view2,
              {backgroundColor: colors.bgDarkPremium, borderColor: colors.goldBorder, borderRadius: radii.lg},
            ]}>
            <Image
              source={artFor(seller?.storeName)}
              blurRadius={20}
              resizeMode="cover"
              style={styles.image1}
              accessible={false}
            />
            <View
              style={[styles.view3, {backgroundColor: withAlpha(colors.bgDarkPremium, 0.6)}]}
            />
            <View
              style={[styles.view4, {gap: spacing.lg, padding: spacing.xl}]}>
              <View style={styles.view5}>
                <ProductCover
                  coverUrl={null}
                  title={seller?.storeName}
                  aspect={1}
                  initialVariant="display"
                  style={{borderRadius: radii.lg}}
                />
              </View>
              <View style={styles.view6}>
                <View
                  style={[
                    styles.view7,
                    {backgroundColor: withAlpha(colors.goldPrestige, 0.14), borderColor: colors.goldBorder, borderRadius: radii.pill},
                  ]}>
                  <Text variant="micro" style={[styles.text1, {color: colors.goldPrestige}]}>
                    {t('mp.sellerPage.eyebrow')}
                  </Text>
                </View>
                <Text variant="title" accessibilityRole="header" style={{color: colors.textOnDark}}>
                  {seller?.storeName ?? ''}
                </Text>
                {seller?.bio ? (
                  <Text variant="bodySmall" numberOfLines={3} style={[
                    styles.text2,
                    {color: colors.textOnDark},
                  ]}>
                    {seller.bio}
                  </Text>
                ) : null}
                {seller && seller.rating !== null ? (
                  <Text variant="caption" style={[styles.text2, {color: colors.textOnDark}]}>
                    {t('commerce.sellerRating', {value: seller.rating.toFixed(1)})}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
          {status === 'success' ? (
            <Text variant="subtitle" accessibilityRole="header">
              {t('mp.sellerProducts')}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        status === 'loading' ? (
          <LoadingState accessibilityLabel={t('content.loading')} />
        ) : (
          <EmptyState
            title={t('mp.sellerPage.emptyTitle')}
            message={t('mp.sellerPage.emptyHint')}
            testID="marketplace-seller-empty"
          />
        )
      }
      renderItem={({item}) => <ProductCard product={item} onPress={onOpenProduct} />}
    />
  );
}

const styles = StyleSheet.create({
  view1: {flex: 1},
  flatList1: {flex: 1},
  view2: {borderWidth: 1, overflow: 'hidden'},
  image1: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0},
  view3: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0},
  view4: {alignItems: 'center', flexDirection: 'row'},
  view5: {width: 88},
  view6: {alignItems: 'flex-start', flex: 1, gap: 6},
  view7: {borderWidth: 1, paddingHorizontal: 9, paddingVertical: 3},
  text1: {textTransform: 'uppercase'},
  text2: {opacity: 0.88},
});
