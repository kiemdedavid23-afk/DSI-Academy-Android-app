/** Carte blanche à contour : titre de section et lignes (commandes, produits). */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useSellerColors, sellerMetrics} from '@shared/designsystem';

export type SellerListCardProps = {
  title: string;
  children: React.ReactNode;
  testID?: string;
};

export function SellerListCard({title, children, testID}: SellerListCardProps) {
  const sellerColors = useSellerColors();
  return (
    <View
      testID={testID}
      style={[
        styles.view1,
        {backgroundColor: sellerColors.bg, borderColor: sellerColors.border, borderRadius: sellerMetrics.cardRadius, padding: sellerMetrics.cardPadding},
      ]}>
      <Text variant="subtitle" accessibilityRole="header" style={{color: sellerColors.ink}}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export type SellerRowProps = {
  title: string;
  subtitle?: string;
  trailing: string;
  testID?: string;
};

/** Ligne : titre et sous-titre à gauche, montant à droite. */
export function SellerRow({title, subtitle, trailing, testID}: SellerRowProps) {
  const sellerColors = useSellerColors();
  return (
    <View
      testID={testID}
      style={styles.view2}>
      <View style={styles.view3}>
        <Text variant="bodySmallStrong" numberOfLines={1} style={{color: sellerColors.ink}}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" numberOfLines={1} style={{color: sellerColors.inkMuted}}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Text variant="bodySmallStrong" style={{color: sellerColors.ink}}>
        {trailing}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderWidth: 1, gap: 12},
  view2: {alignItems: 'center', flexDirection: 'row', gap: 12},
  view3: {flex: 1},
});
