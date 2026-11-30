/** Ligne à barre horizontale : entonnoir de conversion et pays. */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useSellerColors} from '@shared/designsystem';

export type SellerBarRowProps = {
  label: string;
  value: string;
  /** 0 à 1. */
  ratio: number;
  testID?: string;
};

export function SellerBarRow({label, value, ratio, testID}: SellerBarRowProps) {
  const sellerColors = useSellerColors();
  return (
    <View testID={testID} style={styles.view1}>
      <View style={styles.view2}>
        <Text variant="bodySmall" numberOfLines={1} style={[styles.text1, {color: sellerColors.ink}]}>
          {label}
        </Text>
        <Text variant="bodySmallStrong" style={{color: sellerColors.ink}}>
          {value}
        </Text>
      </View>
      <View style={[styles.view3, {backgroundColor: sellerColors.surfaceMuted}]}>
        <View
          style={[
            styles.view3,
            {backgroundColor: sellerColors.accentDot, width: `${Math.round(ratio * 100)}%`},
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {gap: 4},
  view2: {flexDirection: 'row', gap: 12, justifyContent: 'space-between'},
  text1: {flexShrink: 1},
  view3: {borderRadius: 9999, height: 8},
});
