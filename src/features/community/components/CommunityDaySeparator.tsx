/** Séparateur de jours dans une discussion : pastille centrée, lisible sur tous les fonds de chat. */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';

type Props = {label: string; testID?: string};

export function CommunityDaySeparator({label, testID}: Props) {
  const {colors, spacing, radii} = useTheme();
  return (
    <View style={[styles.wrap, {paddingVertical: spacing.sm}]} testID={testID}>
      <Text
        variant="captionStrong"
        accessibilityRole="header"
        style={[
          styles.pill,
          {
            color: colors.onPhotoText,
            backgroundColor: colors.onPhotoScrim,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: radii.pill,
          },
        ]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {alignItems: 'center'},
  pill: {overflow: 'hidden'},
});
