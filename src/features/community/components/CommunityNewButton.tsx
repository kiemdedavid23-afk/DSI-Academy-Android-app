/**
 * Bouton flottant « + » des Discussions : ouvre l'écran « Nouvelle discussion »
 * (nouveau groupe, nouveau contact, nouvel espace, contacts).
 */

import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import {Icon, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import type {CommunityTarget} from './CommunityHeader';

const SIZE = 56;

type Props = {onNavigate: (target: CommunityTarget) => void};

export function CommunityNewButton({onNavigate}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, glass} = useTheme();
  return (
    <Pressable
      onPress={() => onNavigate('newChat')}
      accessibilityRole="button"
      accessibilityLabel={t('communityApp.actions.new')}
      testID="community-new-button"
      style={({pressed}) => [
        styles.fab,
        {
          right: spacing.lg,
          bottom: spacing.lg,
          borderColor: colors.goldBorder,
          backgroundColor: colors.bgDarkPremium,
          shadowColor: glass.shadowColor,
          opacity: pressed ? 0.9 : 1,
        },
      ]}>
      <Icon name="PlusIcon" size={26} color={colors.goldPrestige} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
});
