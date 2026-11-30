/** Onglets segmentés (Tous · 15 / Publiés · 15 / Brouillons · 0), capture Produits. */

import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {Text, useSellerColors} from '@shared/designsystem';

export type SellerSegmentedProps<T extends string> = {
  options: Array<{id: T; label: string}>;
  value: T;
  onChange: (id: T) => void;
  testID?: string;
};

export function SellerSegmented<T extends string>({
  options,
  value,
  onChange,
  testID,
}: SellerSegmentedProps<T>) {
  const sellerColors = useSellerColors();
  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      style={[styles.view1, {backgroundColor: sellerColors.surfaceMuted}]}>
      {options.map(o => {
        const active = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="tab"
            accessibilityState={{selected: active}}
            style={[styles.pressable2, active ? {backgroundColor: sellerColors.bg} : styles.pressable1]}>
            <Text variant={active ? 'bodySmallStrong' : 'bodySmall'} numberOfLines={1} style={{color: sellerColors.ink}}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderRadius: 9999, flexDirection: 'row', padding: 4},
  pressable1: {backgroundColor: 'transparent'},
  pressable2: {
    alignItems: 'center',
    borderRadius: 9999,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
  },
});
