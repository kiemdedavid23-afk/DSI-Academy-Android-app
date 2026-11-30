/**
 * Ligne du menu Plus : pastille grise avec icône, titre, description sur deux
 * lignes au plus, chevron. Les lignes se rangent dans une carte à contour.
 */

import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {Icon, Text, useSellerColors, sellerMetrics} from '@shared/designsystem';
import {SellerMenuIcon, type SellerMenuIconName} from './SellerMenuIcon';

export type SellerMenuRowProps = {
  icon: SellerMenuIconName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  /** Rouge, sans chevron (Quitter). */
  danger?: boolean;
  testID?: string;
};

export function SellerMenuRow({icon, title, subtitle, onPress, danger = false, testID}: SellerMenuRowProps) {
  const sellerColors = useSellerColors();
  const ink = danger ? sellerColors.negativeText : sellerColors.ink;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      testID={testID}
      style={({pressed}) => ({
        alignItems: 'center',
        flexDirection: 'row',
        gap: 16,
        minHeight: 72,
        opacity: pressed ? 0.7 : 1,
        paddingHorizontal: sellerMetrics.cardPadding,
        paddingVertical: 14,
      })}>
      <View
        style={[styles.view1, {backgroundColor: danger ? sellerColors.negativeBg : sellerColors.surfaceMuted}]}>
        <SellerMenuIcon id={icon} color={ink} size={20} />
      </View>
      <View style={styles.view2}>
        <Text variant="bodySmallStrong" style={{color: ink}}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodySmall" numberOfLines={2} style={{color: sellerColors.inkMuted}}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {danger ? null : <Icon name="ChevronRightIcon" size={18} color={sellerColors.inkMuted} />}
    </Pressable>
  );
}

/** Carte à contour qui range des lignes séparées par un filet. */
export function SellerMenuCard({children, testID}: {children: React.ReactNode[]; testID?: string}) {
  const sellerColors = useSellerColors();
  const rows = React.Children.toArray(children);
  return (
    <View
      testID={testID}
      style={[
        styles.view3,
        {backgroundColor: sellerColors.bg, borderColor: sellerColors.border, borderRadius: sellerMetrics.cardRadius},
      ]}>
      {rows.map((row, i) => (
        <View
          key={i}
          style={i > 0 ? [styles.view4, {borderTopColor: sellerColors.border}] : undefined}>
          {row}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {
    alignItems: 'center',
    borderRadius: 9999,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  view2: {flex: 1, gap: 2},
  view3: {borderWidth: 1, overflow: 'hidden'},
  view4: {borderTopWidth: 1},
});
