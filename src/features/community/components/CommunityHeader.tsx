/**
 * En-tête de la Communauté : plus de bandeau de marque, plus d'onglets, plus de menu ni de
 * loupe. Seul reste un bloc titre (sur-titre doré + titre de la page), posé sous la zone
 * système (encoche / barre d'état) et placé hors du défilement pour rester en place.
 * Le composant ne connaît pas la navigation.
 */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';

export type CommunityTab = 'chats' | 'spaces';
export type CommunityTarget =
  | CommunityTab
  | 'newChat'
  | 'newSpace'
  | 'find'
  | 'newGroup'
  | 'notifications'
  | 'support'
  | 'activity'
  | 'settings'
  | 'chatTheme'
  | 'profile';

type Props = {
  active: CommunityTab;
};

export function CommunityHeader({active}: Props) {
  const {t} = useTranslation();
  const {spacing} = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: insets.top + spacing.lg,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.sm,
      }}
      testID="community-header">
      <Text variant="micro" color="gold" style={styles.eyebrow}>
        {t('communityApp.eyebrow')}
      </Text>
      <Text variant="greeting" accessibilityRole="header">
        {t(`communityApp.titles.${active}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: {letterSpacing: 1.6, textTransform: 'uppercase'},
});
