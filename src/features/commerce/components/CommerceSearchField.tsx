/** Champ de recherche des sections (icône loupe à taille normale, libellé d'accessibilité). */

import React from 'react';
import {TextInput, View, StyleSheet} from 'react-native';
import {Icon, useTheme} from '@shared/designsystem';

export type CommerceSearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  testID?: string;
};

export function CommerceSearchField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  testID,
}: CommerceSearchFieldProps) {
  const {colors, spacing, radii} = useTheme();
  return (
    <View
      style={[
        styles.view1,
        {backgroundColor: colors.bgSurface, borderColor: colors.borderLight, borderRadius: radii.lg, gap: spacing.sm, marginHorizontal: spacing.xl, paddingHorizontal: spacing.lg},
      ]}>
      <Icon name="SearchIcon" size={20} color={colors.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        testID={testID}
        style={[styles.textInput1, {color: colors.textPrimary}]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {alignItems: 'center', borderWidth: 1, flexDirection: 'row', minHeight: 52},
  textInput1: {flex: 1, fontSize: 16, paddingVertical: 12},
});
