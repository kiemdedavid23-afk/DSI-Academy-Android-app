/**
 * Coque de la Communauté (site : CommunityShell.jsx + CommunityShell.css) :
 * bandeau illustré à l'accueil, en-tête compact ailleurs, trois onglets
 * (Discussions, Espaces, Contacts) et menu en feuille du bas.
 * Le composant ne connaît pas la navigation : il appelle `onNavigate`.
 */

import React, {useState} from 'react';
import {ImageBackground, Pressable, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  Icon,
  Scrim,
  Text,
  touch,
  useTheme,
  withAlpha,
  type IconName,
} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {COMMUNITY_BANNER} from '../spaceImages';
import {CommunitySheet} from './CommunitySheet';

export type CommunityTab = 'chats' | 'spaces' | 'contacts';
export type CommunityTarget =
  | CommunityTab
  | 'find'
  | 'newGroup'
  | 'notifications'
  | 'support'
  | 'activity'
  | 'settings'
  | 'chatTheme'
  | 'profile';

const TABS: CommunityTab[] = ['chats', 'spaces', 'contacts'];

type Props = {
  /** `home` : bandeau illustré ; `page` : en-tête compact avec le titre de l'onglet. */
  variant: 'home' | 'page';
  active: CommunityTab;
  onNavigate: (target: CommunityTarget) => void;
};

function RoundButton({
  icon,
  label,
  onPress,
  onBanner,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  onBanner: boolean;
  testID: string;
}) {
  const {colors, radii, glass} = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={{
        width: touch.min,
        height: touch.min,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.round,
        borderWidth: 1,
        borderColor: onBanner ? withAlpha(colors.textOnDark, 0.28) : glass.border,
        backgroundColor: onBanner ? withAlpha(colors.textOnDark, 0.12) : glass.bg,
      }}>
      <Icon name={icon} size={22} color={onBanner ? colors.textOnDark : colors.textPrimary} />
    </Pressable>
  );
}

export function CommunityHeader({variant, active, onNavigate}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const onBanner = variant === 'home';

  const actions = (
    <View style={{flexDirection: 'row', gap: spacing.sm}}>
      <RoundButton
        icon="SearchIcon"
        label={t('communityApp.actions.findMember')}
        onPress={() => onNavigate('find')}
        onBanner={onBanner}
        testID="community-header-find"
      />
      <RoundButton
        icon="MenuIcon"
        label={t('communityApp.actions.menu')}
        onPress={() => setMenuOpen(true)}
        onBanner={onBanner}
        testID="community-header-menu"
      />
    </View>
  );

  const eyebrow = (
    <Text variant="micro" color="gold" style={{letterSpacing: 1.6, textTransform: 'uppercase'}}>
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
    <View style={{gap: spacing.lg, paddingTop: insets.top}} testID="community-header">
      {onBanner ? (
        <ImageBackground
          source={COMMUNITY_BANNER}
          resizeMode="cover"
          style={{
            minHeight: 170,
            padding: spacing.lg,
            justifyContent: 'space-between',
            gap: spacing.xxl,
            overflow: 'hidden',
            borderRadius: radii.lg,
            borderWidth: 1,
            borderColor: colors.goldBorder,
            backgroundColor: colors.bgDarkPremium,
          }}>
          <Scrim from={0.25} to={0.88} />
          <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
            {eyebrow}
            {actions}
          </View>
          <View>
            <Text variant="title" color="onDark" accessibilityRole="header">
              {t('communityApp.titles.home')}
            </Text>
            <Text variant="bodySmall" color="onDark" style={{opacity: 0.85, marginTop: spacing.xs}}>
              {t('communityApp.banner')}
            </Text>
          </View>
        </ImageBackground>
      ) : (
        <View style={{flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between'}}>
          <View style={{flex: 1}}>
            {eyebrow}
            <Text variant="greeting" accessibilityRole="header">
              {t(`communityApp.titles.${active}`)}
            </Text>
          </View>
          {actions}
        </View>
      )}

      <View accessibilityRole="tablist" style={{flexDirection: 'row', gap: spacing.sm}}>
        {TABS.map(tab => {
          const selected = tab === active;
          return (
            <Pressable
              key={tab}
              // Sur une page d'onglet, l'onglet actif ne fait rien ; à l'accueil, il ouvre la liste.
              onPress={() => (selected && !onBanner ? undefined : onNavigate(tab))}
              accessibilityRole="tab"
              accessibilityState={{selected}}
              testID={`community-tab-${tab}`}
              style={{
                flex: 1,
                minHeight: touch.min,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radii.pill,
                borderWidth: 1,
                borderColor: selected ? colors.goldPrestige : glass.border,
                backgroundColor: selected ? colors.goldLight : glass.bg,
              }}>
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
