/**
 * Bouton de la Communauté (site : .cmx-btn) : surface neutre par défaut,
 * variante principale sombre à texte et bordure dorés (.is-primary).
 */

import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import {Icon, Text, touch, useTheme, type IconName} from '@shared/designsystem';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'primary';
  icon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function CommunityButton({
  label,
  onPress,
  variant = 'default',
  icon,
  disabled = false,
  accessibilityLabel,
  testID,
}: Props) {
  const {colors, spacing, radii} = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{disabled}}
      testID={testID}
      style={[
        styles.pressable3,
        disabled ? styles.pressable1 : styles.pressable2,
        {minHeight: touch.min, gap: spacing.sm, paddingHorizontal: spacing.xl, borderRadius: radii.md, borderColor: primary ? colors.goldBorder : colors.borderLight, backgroundColor: primary ? colors.bgDarkPremium : colors.bgSurfaceAlt},
      ]}>
      {icon ? (
        <Icon name={icon} size={18} color={primary ? colors.goldPrestige : colors.textPrimary} />
      ) : null}
      <Text variant="button" color={primary ? 'gold' : 'primary'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable1: {opacity: 0.6},
  pressable2: {opacity: 1},
  pressable3: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
