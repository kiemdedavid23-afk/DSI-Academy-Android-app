/** État vide ou erreur (site : .cmx-state) : carte alignée à gauche, titre, texte, action. */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {CommunityButton} from './CommunityButton';

type Props = {
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Erreur : annoncée aux lecteurs d'écran. */
  alert?: boolean;
  testID?: string;
};

export function CommunityState({title, message, actionLabel, onAction, alert = false, testID}: Props) {
  const {spacing, radii, glass} = useTheme();
  return (
    <View
      accessibilityRole={alert ? 'alert' : undefined}
      testID={testID}
      style={[
        styles.view1,
        {gap: spacing.sm, padding: spacing.xl, borderRadius: radii.lg, borderColor: glass.border, backgroundColor: glass.bg},
      ]}>
      {title ? (
        <Text variant="cardTitle" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {message ? (
        <Text variant="bodySmall" color="secondary">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <CommunityButton variant="primary" label={actionLabel} onPress={onAction} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {alignItems: 'flex-start', borderWidth: 1},
});
