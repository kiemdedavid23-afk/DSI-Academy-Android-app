/**
 * Barre d'onglets propre à l'espace vendeur (T5) : 5 onglets, libellés en
 * majuscules, onglet actif en orange avec un point au-dessus.
 */

import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text, useSellerColors, sellerMetrics} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {SellerTabIcon, type SellerTabId} from './SellerTabIcon';

export const SELLER_TABS: SellerTabId[] = [
  'overview',
  'products',
  'sales',
  'analytics',
  'more',
];

export type SellerTabBarProps = {
  active: SellerTabId;
  onChange: (tab: SellerTabId) => void;
};

export function SellerTabBar({active, onChange}: SellerTabBarProps) {
  const sellerColors = useSellerColors();
  const {t} = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      testID="seller-tabbar"
      style={[
        styles.view1,
        {backgroundColor: sellerColors.bg, borderTopColor: sellerColors.border, height: sellerMetrics.tabBarHeight + insets.bottom, paddingBottom: insets.bottom},
      ]}>
      {SELLER_TABS.map(id => {
        const focused = id === active;
        const color = focused ? sellerColors.accent : sellerColors.tabInactive;
        const label = t(`commerce.sellerSpace.tabs.${id}`);
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            accessibilityRole="tab"
            accessibilityState={{selected: focused}}
            accessibilityLabel={label}
            testID={`seller-tab-${id}`}
            style={styles.pressable1}>
            <View
              style={[styles.view3, focused ? {backgroundColor: sellerColors.accentDot} : styles.view2]}
            />
            <SellerTabIcon id={id} color={color} />
            <Text
              variant="micro"
              numberOfLines={1}
              style={{color}}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderTopWidth: 1, flexDirection: 'row'},
  pressable1: {alignItems: 'center', flex: 1, gap: 2, justifyContent: 'center'},
  view2: {backgroundColor: 'transparent'},
  view3: {borderRadius: 3, height: 6, width: 6},
});
