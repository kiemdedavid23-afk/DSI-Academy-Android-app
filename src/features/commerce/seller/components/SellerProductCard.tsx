/** Carte produit de la liste (capture Produits) : couverture colorée, menu ⋮, badge et prix. */

import React from 'react';
import {Image, Pressable, View, StyleSheet} from 'react-native';
import {Text, useSellerColors} from '@shared/designsystem';

export type SellerProductCardProps = {
  title: string;
  categoryLabel: string;
  coverUrl: string | null;
  /** Alterne pêche / ciel d'une carte à l'autre. */
  tone: 'peach' | 'sky';
  statusLabel: string;
  statusTone: 'positive' | 'neutral' | 'negative';
  priceLabel: string;
  menuLabel: string;
  busy?: boolean;
  onPress: () => void;
  onMenu: () => void;
  testID?: string;
};

export function SellerProductCard({
  title,
  categoryLabel,
  coverUrl,
  tone,
  statusLabel,
  statusTone,
  priceLabel,
  menuLabel,
  busy = false,
  onPress,
  onMenu,
  testID,
}: SellerProductCardProps) {
  const sellerColors = useSellerColors();
  const badgeBg =
    statusTone === 'positive'
      ? sellerColors.positiveBadgeBg
      : statusTone === 'negative'
      ? sellerColors.negativeBg
      : sellerColors.surfaceMuted;
  const badgeInk =
    statusTone === 'positive'
      ? sellerColors.positiveText
      : statusTone === 'negative'
      ? sellerColors.negativeText
      : sellerColors.inkMuted;
  return (
    <View testID={testID} style={[styles.view3, busy ? styles.view1 : styles.view2]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={[
          styles.pressable1,
          {backgroundColor: tone === 'peach' ? sellerColors.coverPeach : sellerColors.coverSky},
        ]}>
        {coverUrl ? (
          <Image
            source={{uri: coverUrl}}
            resizeMode="cover"
            style={styles.image1}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <>
            <View
              style={[styles.view4, styles.accentDotOffset, {backgroundColor: sellerColors.accentDot}]}
            />
            <Text variant="caption" style={[styles.text1, {color: sellerColors.inkMuted}]}>
              {categoryLabel}
            </Text>
            <Text variant="title" numberOfLines={3} style={{color: sellerColors.ink}}>
              {title}
            </Text>
          </>
        )}
      </Pressable>
      <Pressable
        onPress={onMenu}
        accessibilityRole="button"
        accessibilityLabel={menuLabel}
        hitSlop={4}
        style={[styles.pressable2, {backgroundColor: sellerColors.bg}]}>
        <Text variant="title" style={{color: sellerColors.ink}}>
          ⋮
        </Text>
      </Pressable>
      <Text variant="bodySmallStrong" numberOfLines={2} style={{color: sellerColors.ink}}>
        {title}
      </Text>
      <View style={styles.view5}>
        <View style={[styles.view6, {backgroundColor: badgeBg}]}>
          <Text variant="caption" style={{color: badgeInk}}>
            {statusLabel}
          </Text>
        </View>
        <Text variant="bodySmall" style={{color: sellerColors.inkMuted}}>
          {priceLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  accentDotOffset: {bottom: -40, right: -30},
  view1: {opacity: 0.5},
  view2: {opacity: 1},
  view3: {flex: 1, gap: 8},
  pressable1: {aspectRatio: 1, borderRadius: 24, overflow: 'hidden', padding: 16},
  image1: {height: '100%', position: 'absolute', width: '100%'},
  view4: {borderRadius: 9999, height: 110, position: 'absolute', width: 110},
  text1: {textTransform: 'uppercase'},
  pressable2: {
    alignItems: 'center',
    borderRadius: 9999,
    height: 44,
    justifyContent: 'center',
    position: 'absolute',
    right: 8,
    top: 8,
    width: 44,
  },
  view5: {alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  view6: {borderRadius: 9999, paddingHorizontal: 12, paddingVertical: 4},
});
