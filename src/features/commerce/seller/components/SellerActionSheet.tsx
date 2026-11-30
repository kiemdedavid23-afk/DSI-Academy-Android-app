/** Feuille d'actions du menu ⋮ d'un produit. */

import React from 'react';
import {Modal, Pressable, View, StyleSheet} from 'react-native';
import {Text, useSellerColors} from '@shared/designsystem';

export type SellerActionSheetProps = {
  visible: boolean;
  title: string;
  actions: Array<{id: string; label: string; danger?: boolean}>;
  onSelect: (id: string) => void;
  onClose: () => void;
  closeLabel: string;
};

export function SellerActionSheet({
  visible,
  title,
  actions,
  onSelect,
  onClose,
  closeLabel,
}: SellerActionSheetProps) {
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
          <Text variant="subtitle" numberOfLines={1} style={[styles.text1, {color: sellerColors.ink}]}>
            {title}
          </Text>
          {actions.map(a => (
            <Pressable
              key={a.id}
              onPress={() => onSelect(a.id)}
              accessibilityRole="button"
              style={styles.pressable2}>
              <Text
                variant="bodySmallStrong"
                style={{color: a.danger ? sellerColors.negativeText : sellerColors.ink}}>
                {a.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pressable1: {flex: 1, justifyContent: 'flex-end'},
  view1: {borderTopLeftRadius: 24, borderTopRightRadius: 24, gap: 4, padding: 16},
  text1: {paddingBottom: 8},
  pressable2: {justifyContent: 'center', minHeight: 48},
});
