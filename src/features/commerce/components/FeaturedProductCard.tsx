/**
 * Carte « À LA UNE » : fond sombre, vignette à gauche ; à droite pastille dorée,
 * titre, boutique, prix et bouton doré « Voir le produit ».
 */

import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {Icon, Text, useTheme, withAlpha} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {formatDsiAmount} from '../logic/format';
import type {CommerceProduct} from '../store/commerceTypes';
import {ProductCover} from './ProductCover';

const THUMB = 112;

export type FeaturedProductCardProps = {
  product: CommerceProduct;
  onPress: (product: CommerceProduct) => void;
};

export function FeaturedProductCard({product, onPress}: FeaturedProductCardProps) {
  const {t} = useTranslation();
  const {colors, spacing, radii, touch} = useTheme();
  const subtitle = product.storeName ?? product.tagline;

  return (
    <View
      testID="commerce-featured"
      style={[
        styles.view1,
        {backgroundColor: colors.bgDarkPremium, borderColor: colors.goldBorder, borderRadius: radii.lg, gap: spacing.lg, marginHorizontal: spacing.xl, padding: spacing.lg},
      ]}>
      <View style={{width: THUMB}}>
        <ProductCover coverUrl={product.coverUrl} title={product.title} />
      </View>
      <View style={[styles.view2, {gap: spacing.xs}]}>
        <View
          style={[
            styles.view3,
            {backgroundColor: withAlpha(colors.goldPrestige, 0.14), borderColor: colors.goldBorder, borderRadius: radii.sm, paddingHorizontal: spacing.md},
          ]}>
          <Text variant="micro" color="gold" style={styles.text1}>
            {t('commerce.shell.featured')}
          </Text>
        </View>
        <Text variant="subtitle" color="onDark" numberOfLines={3}>
          {product.title}
        </Text>
        {subtitle ? (
          <Text variant="bodySmall" color="onDark" numberOfLines={1} style={styles.text2}>
            {subtitle}
          </Text>
        ) : null}
        <Text variant="bodyStrong" color="onDark">
          {product.free ? t('mp.card.free') : `${formatDsiAmount(product.priceDsi)} `}
          {product.free ? null : (
            <Text variant="micro" color="onDark" style={styles.text3}>
              {t('mp.card.currency')}
            </Text>
          )}
        </Text>
        <Pressable
          onPress={() => onPress(product)}
          accessibilityRole="button"
          accessibilityLabel={t('commerce.openProduct', {title: product.title})}
          testID="commerce-featured-open"
          style={[
            styles.pressable1,
            {backgroundColor: colors.goldPrestige, borderRadius: radii.md, gap: spacing.sm, marginTop: spacing.xs, minHeight: touch.min, paddingHorizontal: spacing.lg},
          ]}>
          <Text variant="button" style={[styles.text4, {color: colors.bgDarkPremium}]}>
            {t('commerce.shell.viewProduct')}
          </Text>
          <Icon name="ArrowRightIcon" size={18} color={colors.bgDarkPremium} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderWidth: 1, flexDirection: 'row'},
  view2: {flex: 1},
  view3: {alignSelf: 'flex-start', borderWidth: 1, paddingVertical: 2},
  text1: {letterSpacing: 0.8, textTransform: 'uppercase'},
  text2: {opacity: 0.85},
  text3: {opacity: 0.8},
  pressable1: {alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between'},
  text4: {flexShrink: 1},
});
