/** Carte sombre « Solde disponible » avec le bouton orange « Retirer ». */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useSellerColors, sellerMetrics} from '@shared/designsystem';
import {SellerPillButton} from './SellerPillButton';

export type SellerBalanceCardProps = {
  label: string;
  amount: string;
  currency: string;
  /** Ligne facultative sous le montant (« En attente : … »). */
  pendingText?: string;
  withdrawLabel: string;
  onWithdraw: () => void;
};

export function SellerBalanceCard({
  label,
  amount,
  currency,
  pendingText,
  withdrawLabel,
  onWithdraw,
}: SellerBalanceCardProps) {
  const sellerColors = useSellerColors();
  return (
    <View
      testID="seller-balance-card"
      style={[
        styles.view1,
        {backgroundColor: sellerColors.balanceBg, borderRadius: sellerMetrics.cardRadius, padding: sellerMetrics.cardPadding},
      ]}>
      <Text variant="bodySmall" style={{color: sellerColors.inkOnDarkMuted}}>
        {label}
      </Text>
      <View style={styles.view2}>
        <Text variant="display" style={{color: sellerColors.onDark}}>
          {amount}
        </Text>
        <Text variant="bodySmallStrong" style={{color: sellerColors.inkOnDarkMuted}}>
          {currency}
        </Text>
      </View>
      {pendingText ? (
        <Text variant="caption" style={{color: sellerColors.inkOnDarkMuted}}>
          {pendingText}
        </Text>
      ) : null}
      <SellerPillButton
        tone="orange"
        label={withdrawLabel}
        onPress={onWithdraw}
        testID="seller-withdraw"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {gap: 12},
  view2: {alignItems: 'baseline', flexDirection: 'row', gap: 6},
});
