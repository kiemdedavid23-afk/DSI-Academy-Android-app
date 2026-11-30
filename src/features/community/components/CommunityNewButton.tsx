/** Bouton flottant « Nouvelle » (site : CommunityNewMenu.jsx) et sa feuille. Accueil et Discussions. */

import React, {useState} from 'react';
import {Pressable} from 'react-native';
import {Icon, Text, touch, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import type {CommunityTarget} from './CommunityHeader';
import {CommunitySheet} from './CommunitySheet';

type Props = {onNavigate: (target: CommunityTarget) => void};

export function CommunityNewButton({onNavigate}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const [open, setOpen] = useState(false);
  const go = (target: CommunityTarget) => () => {
    setOpen(false);
    onNavigate(target);
  };
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        testID="community-new-button"
        style={{
          position: 'absolute',
          right: spacing.lg,
          bottom: spacing.lg,
          minHeight: touch.min + spacing.xs,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.xl,
          borderRadius: radii.pill,
          borderWidth: 1,
          borderColor: colors.goldBorder,
          backgroundColor: colors.bgDarkPremium,
          shadowColor: glass.shadowColor,
          shadowOpacity: 0.3,
          shadowRadius: 12,
          shadowOffset: {width: 0, height: 8},
          elevation: 8,
        }}>
        <Icon name="PlusIcon" size={20} color={colors.goldPrestige} />
        <Text variant="bodyStrong" color="gold">
          {t('communityApp.actions.new')}
        </Text>
      </Pressable>
      <CommunitySheet
        visible={open}
        title={t('communityApp.newMenu.title')}
        onClose={() => setOpen(false)}
        testID="community-new-menu"
        items={[
          {id: 'write', label: t('communityApp.newMenu.writeContact'), icon: 'UserIcon', onPress: go('contacts')},
          {id: 'group', label: t('communityApp.newMenu.newGroup'), icon: 'PlusIcon', onPress: go('newGroup')},
          {id: 'find', label: t('communityApp.newMenu.findMember'), icon: 'SearchIcon', onPress: go('find')},
        ]}
      />
    </>
  );
}
