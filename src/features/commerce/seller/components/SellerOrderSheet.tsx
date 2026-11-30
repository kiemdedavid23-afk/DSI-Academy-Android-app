/** Détail d'une vente : montants et statut. Aucune donnée technique (D17). */

import React from 'react';
import {Modal, Pressable, View, StyleSheet} from 'react-native';
import {Text, useSellerColors} from '@shared/designsystem';

export type SellerOrderSheetProps = {
  visible: boolean;
  title: string;
  rows: Array<{label: string; value: string}>;
  closeLabel: string;
  onClose: () => void;
};

export function SellerOrderSheet({visible, title, rows, closeLabel, onClose}: SellerOrderSheetProps) {
  const sellerColors = useSellerColors();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        style={[styles.pressable1, {backgroundColor: sellerColors.scrim}]}>
        <View
          style={[styles.view1, {backgroundColor: sellerColors.bg}]}>
          <Text variant="subtitle" accessibilityRole="header" numberOfLines={2} style={{color: sellerColors.ink}}>
            {title}
          </Text>
          {rows.map(r => (
            <View key={r.label} style={styles.view2}>
              <Text variant="bodySmall" style={{color: sellerColors.inkMuted}}>
                {r.label}
              </Text>
              <Text variant="bodySmallStrong" style={[styles.text1, {color: sellerColors.ink}]}>
                {r.value}
              </Text>
            </View>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pressable1: {flex: 1, justifyContent: 'flex-end'},
  view1: {borderTopLeftRadius: 24, borderTopRightRadius: 24, gap: 12, padding: 16},
  view2: {flexDirection: 'row', gap: 12, justifyContent: 'space-between'},
  text1: {flexShrink: 1, textAlign: 'right'},
});
