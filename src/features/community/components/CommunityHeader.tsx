/**
 * En-tête de la Communauté (façon Telegram) : ligne de marque « DSI Academy » en bleu de
 * marque (pas en or) avec les 3 points verticaux à droite (futur menu de navigation de la
 * page), puis sur-titre doré et titre de la page. Le tout est posé sous la zone système
 * (barre d'état) et placé hors du défilement pour rester en place.
 * Le composant ne connaît pas la navigation : il appelle `onOpenMenu`.
 */

import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text, touch, useTheme} from '@shared/designsystem';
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
  /** Appui sur les 3 points. Le contenu du menu est à définir : sans action pour l'instant. */
  onOpenMenu?: () => void;
};

export function CommunityHeader({active, onOpenMenu}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, isDark} = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: insets.top + spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.sm,
      }}
      testID="community-header">
      <View style={[styles.brandRow, {marginBottom: spacing.md}]}>
        <Text
          style={[styles.brand, {color: isDark ? colors.titleOnDark : colors.royalStart}]}
          numberOfLines={1}
          accessibilityRole="header">
          DSI Academy
        </Text>
        <Pressable
          onPress={onOpenMenu}
          accessibilityRole="button"
          accessibilityLabel={t('communityApp.actions.menu')}
          testID="community-header-menu"
          hitSlop={8}
          style={styles.menuButton}>
          <View style={[styles.dot, {backgroundColor: colors.textPrimary}]} />
          <View style={[styles.dot, {backgroundColor: colors.textPrimary}]} />
          <View style={[styles.dot, {backgroundColor: colors.textPrimary}]} />
        </Pressable>
      </View>
      <Text variant="micro" color="gold" style={styles.eyebrow}>
        {t('communityApp.eyebrow')}
      </Text>
      <Text variant="greeting">
        {t(`communityApp.titles.${active}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  brand: {flex: 1, fontFamily: 'Fraunces-Bold', fontSize: 26, lineHeight: 34},
  menuButton: {
    width: touch.min,
    height: touch.min,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dot: {width: 5, height: 5, borderRadius: 2.5},
  eyebrow: {letterSpacing: 1.6, textTransform: 'uppercase'},
});
