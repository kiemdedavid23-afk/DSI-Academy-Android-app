/**
 * Bouton de la Communauté (site : .cmx-btn) : surface neutre par défaut,
 * variante principale sombre à texte et bordure dorés (.is-primary).
 */

import React from 'react';
import {Pressable} from 'react-native';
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
      style={{
        minHeight: touch.min,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.xl,
        borderRadius: radii.md,
        borderWidth: 1,
        borderColor: primary ? colors.goldBorder : colors.borderLight,
        backgroundColor: primary ? colors.bgDarkPremium : colors.bgSurfaceAlt,
        opacity: disabled ? 0.6 : 1,
      }}>
      {icon ? (
        <Icon name={icon} size={18} color={primary ? colors.goldPrestige : colors.textPrimary} />
      ) : null}
      <Text variant="button" color={primary ? 'gold' : 'primary'}>
        {label}
      </Text>
    </Pressable>
  );
}
