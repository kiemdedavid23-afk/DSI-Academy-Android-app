/**
 * Fiche produit commune (site : MpProductPage). Entête immersif : fond flou de
 * la couverture, couverture nette, puces, titre, vendeur, note. Corps : favori,
 * garanties, description, puis `renderAction` (extras de la source). Barre
 * d'achat fixe en bas (`renderBar`) avec le prix. Le produit venu de la liste
 * s'affiche tout de suite ; la fiche est relue pour les champs complets.
 */

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {Image, Pressable, ScrollView, View, StyleSheet} from 'react-native';
import {
  Button,
  ErrorState,
  Icon,
  LoadingState,
  Text,
  useTheme,
  withAlpha,
} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {Glyph} from '../components/CheckoutGlyphs';
import {PriceTag} from '../components/PriceTag';
import {ProductCover} from '../components/ProductCover';
import {RatingStars} from '../components/Stars';
import {artFor} from '../logic/art';
import {categoryKeys, commerceErrorKey} from '../logic/errorKey';
import {trackListingView} from '../store/visitTracker';
import {COMMERCE_STORES} from '../store/commerceStores';
import type {CommerceProduct, CommerceSource} from '../store/commerceTypes';

const BAR_HEIGHT = 84;

export type CommerceProductScreenProps = {
  source: CommerceSource;
  id: string;
  /** Produit déjà connu (liste) : affiché sans attendre le Worker. */
  seed?: CommerceProduct | null;
  /** Contenu propre à la source, sous la description (panier, vendeur, avis…). */
  renderAction?: (product: CommerceProduct) => React.ReactNode;
  /** Bouton d'achat de la barre fixe, à côté du prix. */
  renderBar?: (product: CommerceProduct) => React.ReactNode;
};

export function CommerceProductScreen({
  source,
  id,
  seed,
  renderAction,
  renderBar,
}: CommerceProductScreenProps) {
  const stores = COMMERCE_STORES[source];
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const [favError, setFavError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const detail = useSyncExternalStore(stores.detail.subscribe, stores.detail.getState);
  const favs = useSyncExternalStore(stores.favorites.subscribe, stores.favorites.getState);

  useEffect(() => {
    setExpanded(false);
    stores.detail.open(id, seed ?? null);
    stores.favorites.loadIds();
    // `seed` n'est lu qu'à l'ouverture : un changement ne doit pas relancer l'appel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stores, id]);

  // Suivi des visites : fiche Marketplace seulement, sans effet visible.
  useEffect(() => {
    if (source === 'marketplace') {
      trackListingView(id);
    }
  }, [source, id]);

  const product = detail.id === id ? detail.product : null;

  if (!product) {
    if (detail.id === id && detail.status === 'error') {
      return (
        <View style={[styles.view1, {backgroundColor: colors.bgApp}]}>
          <ErrorState
            message={t(commerceErrorKey(detail.errorKind))}
            retryLabel={t('common.retry')}
            onRetry={() => { stores.detail.open(id, null); }}
            testID="commerce-product-error"
          />
        </View>
      );
    }
    return (
      <View style={[styles.view1, {backgroundColor: colors.bgApp}]}>
        <LoadingState accessibilityLabel={t('content.loading')} />
      </View>
    );
  }

  const isFavorite = favs.ids.includes(product.id);

  const onToggle = async () => {
    setFavError(null);
    const res = await stores.favorites.toggle(product);
    if (!res.ok) {
      setFavError(
        res.errorKind === 'unauthorized' || res.errorKind === 'noProof'
          ? commerceErrorKey(res.errorKind)
          : 'mp.pd.favoriteNote.error',
      );
    }
  };

  const category = product.category
    ? t(categoryKeys(source, product.category), {
        defaultValue: product.category.charAt(0).toUpperCase() + product.category.slice(1),
      })
    : null;
  const rating =
    product.reviewAvg !== null && product.reviewCount > 0 ? product.reviewAvg : null;
  const long = (product.description ?? '').length > 220;
  const chip = {
    borderColor: withAlpha(colors.textOnDark, 0.28),
    backgroundColor: withAlpha(colors.bgDarkPremium, 0.55),
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  };

  return (
    <View style={[styles.view1, {backgroundColor: colors.bgApp}]} testID={`screen-${source}-product`}>
      <ScrollView
        contentContainerStyle={{paddingBottom: renderBar ? BAR_HEIGHT + spacing.xl : spacing.xxxl}}>
        <View
          style={[styles.view2, {backgroundColor: colors.bgDarkPremium, borderBottomColor: colors.goldBorder}]}>
          <Image
            source={product.coverUrl ? {uri: product.coverUrl} : artFor(product.title)}
            blurRadius={24}
            resizeMode="cover"
            style={styles.image1}
            accessible={false}
          />
          <View
            style={[styles.view3, {backgroundColor: withAlpha(colors.bgDarkPremium, 0.55)}]}
          />
          <View
            style={[
              styles.view4,
              {gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.xl},
            ]}>
            <View style={styles.view5}>
              <ProductCover source={source} coverUrl={product.coverUrl} title={product.title} />
            </View>
            <View style={styles.view6}>
              {category ? (
                <View style={chip}>
                  <Text variant="micro" style={[styles.text1, {color: colors.textOnDark}]}>
                    {category}
                  </Text>
                </View>
              ) : null}
              {product.free ? (
                <View
                  style={[
                    chip,
                    {
                      backgroundColor: withAlpha(colors.goldPrestige, 0.14),
                      borderColor: colors.goldBorder,
                    },
                  ]}>
                  <Text variant="micro" style={[styles.text1, {color: colors.goldPrestige}]}>
                    {t('mp.card.free')}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text variant="title" accessibilityRole="header" style={[styles.text2, {color: colors.textOnDark}]}>
              {product.title}
            </Text>
            {product.storeName ? (
              <Text
                variant="bodySmall"
                style={[styles.text3, {color: colors.textOnDark, textDecorationColor: colors.goldPrestige}]}>
                {t('mp.pd.by', {store: product.storeName})}
              </Text>
            ) : null}
            {rating !== null || product.salesCount > 0 ? (
              <View
                style={[styles.view7, {gap: spacing.md}]}>
                {rating !== null ? (
                  <View
                    style={styles.view8}
                    accessibilityLabel={t('mp.pd.ratingAria', {value: rating.toFixed(1)})}>
                    <RatingStars value={rating} />
                    <Text variant="captionStrong" style={{color: colors.textOnDark}}>
                      {rating.toFixed(1)}
                    </Text>
                    <Text variant="caption" style={[styles.text4, {color: colors.textOnDark}]}>
                      {`(${t('mp.pd.reviewCount', {count: product.reviewCount})})`}
                    </Text>
                  </View>
                ) : null}
                {product.salesCount > 0 ? (
                  <Text variant="caption" style={[styles.text4, {color: colors.textOnDark}]}>
                    {t('mp.pd.sold', {count: product.salesCount})}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>

        <View style={{gap: spacing.xl, padding: spacing.xl}}>
          <View style={[styles.view9, {gap: spacing.sm}]}>
            <Pressable
              onPress={() => { onToggle(); }}
              accessibilityRole="button"
              accessibilityState={{selected: isFavorite}}
              accessibilityLabel={isFavorite ? t('mp.pd.favoriteOn') : t('mp.pd.favoriteOff')}
              testID="commerce-favorite-toggle"
              style={[
                styles.pressable1,
                {backgroundColor: isFavorite ? colors.goldLight : colors.bgSurface, borderColor: isFavorite ? colors.goldBorder : colors.borderLight, borderRadius: radii.pill},
              ]}>
              <Icon
                name="BookmarkIcon"
                size={22}
                color={isFavorite ? colors.goldPrestige : colors.textPrimary}
              />
            </Pressable>
          </View>
          {favError ? (
            <Text variant="caption" color="secondary" testID="commerce-favorite-error">
              {t(favError)}
            </Text>
          ) : null}

          {source === 'marketplace' ? (
            <View style={{gap: spacing.md}} testID="commerce-perks">
              <View style={[styles.view10, {gap: spacing.md}]}>
                <Glyph name="clock" size={28} color={colors.goldPrestige} />
                <Text variant="bodySmall" color="secondary" style={styles.text5}>
                  {t('mp.pd.instant')}
                </Text>
              </View>
              <View style={[styles.view10, {gap: spacing.md}]}>
                <Icon name="ShieldIcon" size={28} color={colors.goldPrestige} />
                <Text variant="bodySmall" color="secondary" style={styles.text5}>
                  {t('mp.pd.secure')}
                </Text>
              </View>
            </View>
          ) : null}

          {product.tagline ? (
            <Text variant="body" color="secondary">
              {product.tagline}
            </Text>
          ) : null}

          {product.description ? (
            <View style={{gap: spacing.sm}}>
              <Text variant="subtitle" accessibilityRole="header">
                {t('mp.pd.description')}
              </Text>
              <Text variant="body" color="secondary" numberOfLines={expanded || !long ? undefined : 5}>
                {product.description}
              </Text>
              {long ? (
                <Button
                  variant="ghost"
                  label={expanded ? t('mp.pd.showLess') : t('mp.pd.showMore')}
                  onPress={() => setExpanded(v => !v)}
                  testID="commerce-description-toggle"
                />
              ) : null}
            </View>
          ) : null}

          {renderAction ? renderAction(product) : null}
        </View>
      </ScrollView>

      {renderBar ? (
        <View
          style={[
            styles.view11,
            {backgroundColor: colors.bgSurface, borderTopColor: colors.goldBorder, gap: spacing.lg, minHeight: BAR_HEIGHT, paddingHorizontal: spacing.xl, paddingVertical: spacing.md},
          ]}
          testID="commerce-buy-bar">
          <View>
            <Text variant="caption" color="secondary">
              {t('mp.pd.price')}
            </Text>
            <PriceTag priceDsi={product.priceDsi} free={product.free} large />
          </View>
          <View style={styles.view12}>{renderBar(product)}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {flex: 1},
  view2: {borderBottomWidth: 1, overflow: 'hidden'},
  image1: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0},
  view3: {position: 'absolute', top: 0, bottom: 0, left: 0, right: 0},
  view4: {alignItems: 'center'},
  view5: {maxWidth: 240, width: '60%'},
  view6: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center'},
  text1: {textTransform: 'uppercase'},
  text2: {textAlign: 'center'},
  text3: {opacity: 0.9, textDecorationLine: 'underline'},
  view7: {alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center'},
  view8: {alignItems: 'center', flexDirection: 'row', gap: 6},
  text4: {opacity: 0.85},
  view9: {alignItems: 'center', flexDirection: 'row', justifyContent: 'flex-end'},
  pressable1: {
    alignItems: 'center',
    borderWidth: 1,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  view10: {alignItems: 'center', flexDirection: 'row'},
  text5: {flex: 1},
  view11: {
    alignItems: 'center',
    borderTopWidth: 1,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 0,
    position: 'absolute',
    right: 0,
  },
  view12: {flex: 1, maxWidth: 220},
});
