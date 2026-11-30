/**
 * Coque de la Communauté (site : CommunityShell.jsx + CommunityShell.css) :
 * en-tête compact avec le titre de l'onglet, deux onglets (Discussions, Espaces)
 * et menu en feuille du bas. Les contacts se trouvent derrière le bouton « + ». Le bandeau de marque est dans la pile.
 * Le composant ne connaît pas la navigation : il appelle `onNavigate`.
 */

import React, {useState} from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {Icon, Text, touch, useTheme, type IconName} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {CommunitySheet} from './CommunitySheet';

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

const TABS: CommunityTab[] = ['chats', 'spaces'];

type Props = {
  active: CommunityTab;
  onNavigate: (target: CommunityTarget) => void;
};

function RoundButton({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  testID: string;
}) {
  const {colors, radii, glass} = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={[
        styles.pressable1,
        {width: touch.min, height: touch.min, borderRadius: radii.round, borderColor: glass.border, backgroundColor: glass.bg},
      ]}>
      <Icon name={icon} size={22} color={colors.textPrimary} />
    </Pressable>
  );
}

export function CommunityHeader({active, onNavigate}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const actions = (
    <View style={[styles.view1, {gap: spacing.sm}]}>
      <RoundButton
        icon="SearchIcon"
        label={t('communityApp.actions.findMember')}
        onPress={() => onNavigate('find')}
        testID="community-header-find"
      />
      <RoundButton
        icon="MenuIcon"
        label={t('communityApp.actions.menu')}
        onPress={() => setMenuOpen(true)}
        testID="community-header-menu"
      />
    </View>
  );

  const eyebrow = (
    <Text variant="micro" color="gold" style={styles.text1}>
      {t('communityApp.eyebrow')}
    </Text>
  );

  const go = (target: CommunityTarget) => () => {
    setMenuOpen(false);
    onNavigate(target);
  };

  const menuItems = [
    {id: 'notifications', label: t('communityApp.menu.notifications'), icon: 'BellIcon' as const, onPress: go('notifications')},
    {id: 'support', label: t('communityApp.menu.support'), icon: 'HelpIcon' as const, onPress: go('support')},
    {id: 'activity', label: t('communityApp.titles.activity'), icon: 'ActivityIcon' as const, onPress: go('activity')},
    {id: 'chatTheme', label: t('communityApp.titles.chatTheme'), icon: 'MoonIcon' as const, onPress: go('chatTheme')},
    {id: 'settings', label: t('communityApp.titles.settings'), icon: 'SettingsIcon' as const, onPress: go('settings')},
    {id: 'profile', label: t('communityApp.menu.profile'), icon: 'UserIcon' as const, onPress: go('profile')},
  ];

  return (
    <View style={{gap: spacing.lg}} testID="community-header">
      <View style={styles.view3}>
        <View style={styles.view4}>
          {eyebrow}
          <Text variant="greeting" accessibilityRole="header">
            {t(`communityApp.titles.${active}`)}
          </Text>
        </View>
        {actions}
      </View>

      <View accessibilityRole="tablist" style={[styles.view1, {gap: spacing.sm}]}>
        {TABS.map(tab => {
          const selected = tab === active;
          return (
            <Pressable
              key={tab}
              // L'onglet actif ne fait rien.
              onPress={() => (selected ? undefined : onNavigate(tab))}
              accessibilityRole="tab"
              accessibilityState={{selected}}
              testID={`community-tab-${tab}`}
              style={[
                styles.pressable2,
                {minHeight: touch.min, borderRadius: radii.pill, borderColor: selected ? colors.goldPrestige : glass.border, backgroundColor: selected ? colors.goldLight : glass.bg},
              ]}>
              <Text variant="bodySmallStrong" color={selected ? 'primary' : 'secondary'}>
                {t(`communityApp.tabs.${tab}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <CommunitySheet
        visible={menuOpen}
        title={t('communityApp.menu.title')}
        items={menuItems}
        onClose={() => setMenuOpen(false)}
        testID="community-menu"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pressable1: {alignItems: 'center', justifyContent: 'center', borderWidth: 1},
  view1: {flexDirection: 'row'},
  text1: {letterSpacing: 1.6, textTransform: 'uppercase'},
  view3: {flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between'},
  view4: {flex: 1},
  pressable2: {flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1},
});
