/**
 * Paramètres généraux de l'application — hub sur fond uni + sous-vues. Visuel : SettingsKit.
 * Écran de plein droit (feature `settings`), ouvert depuis n'importe quel espace avec
 * `navigation.navigate('Settings', {from: <espace d'origine>})` : le retour ramène à `from`.
 */

import React, {useCallback, useState, useSyncExternalStore} from 'react';
import {View, Pressable, Alert, BackHandler, StyleSheet} from 'react-native';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {Text, useTheme, Icon, MemberAvatar} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {
  logoutMember,
  memberProfileStore,
  useMemberAvatar,
} from '@shared/store';
import {SettingsVersionFooter} from '../views/SettingsVersionFooter';
import {SettingsAccountView} from '../views/SettingsAccountView';
import {SettingsPreferencesView} from '../views/SettingsPreferencesView';
import {SettingsSecurityView} from '../views/SettingsSecurityView';
import {SettingsHelpView} from '../views/SettingsHelpView';
import {
  SettingsScaffold,
  SettingsGroup,
  SettingsRow,
  SettingsBadge,
} from '../components/SettingsKit';

type Section = 'hub' | 'account' | 'preferences' | 'security' | 'help';

export function SettingsHubScreen() {
  const {t} = useTranslation();
  const {colors, radii} = useTheme();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  // Espace d'où l'on vient (Community, Academy, MemberSpace, Shop, Marketplace).
  const origin: string = route.params?.from ?? 'MemberSpace';
  const [section, setSection] = useState<Section>('hub');
  // Photo : même origine que le tiroir (une seule requête pour tous les écrans).
  const {avatarUrl, onImageError} = useMemberAvatar();

  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
  );

  // Quitte les Paramètres et revient à l'espace d'origine.
  const leave = useCallback(() => {
    navigation.navigate(origin);
  }, [navigation, origin]);

  // Le retour Android ferme d'abord la sous-page, puis revient à l'espace d'origine.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (section !== 'hub') {
          setSection('hub');
        } else {
          leave();
        }
        return true;
      });
      return () => sub.remove();
    }, [section, leave]),
  );

  const onLogout = () => {
    Alert.alert(t('settings.security.logoutTitle'), t('drawer.logoutConfirm'), [
      {text: t('common.cancel'), style: 'cancel'},
      {
        text: t('settings.logout'),
        style: 'destructive',
        onPress: () => {
          logoutMember();
        },
      },
    ]);
  };

  const toHub = () => setSection('hub');

  if (section === 'account') {
    return <SettingsAccountView onBack={toHub} />;
  }
  if (section === 'preferences') {
    return <SettingsPreferencesView onBack={toHub} />;
  }
  if (section === 'security') {
    return <SettingsSecurityView onBack={toHub} onLogout={onLogout} />;
  }
  if (section === 'help') {
    return <SettingsHelpView onBack={toHub} />;
  }

  const p = profile.data;
  const fullName = p ? `${p.prenom} ${p.nom}`.trim() : '—';

  return (
    <SettingsScaffold
      title={t('settings.title')}
      onBack={leave}
      onInfo={() => setSection('help')}
      backLabel={t('settings.back')}
      infoLabel={t('settings.sections.help.title')}
      testID="screen-settings">
      {/* Carte membre */}
      <Pressable
        onPress={() => navigation.navigate('MemberSpace', {screen: 'MemberProfile'})}
        accessibilityRole="button"
        style={[
          styles.pressable1,
          {backgroundColor: colors.bgSurface, borderColor: colors.borderLight, borderRadius: radii.lg + 6},
        ]}>
        <MemberAvatar
          initials={`${p?.prenom?.[0] || 'D'}${p?.nom?.[0] || ''}`.toUpperCase()}
          size="md"
          src={avatarUrl}
          onImageError={onImageError}
        />
        <View style={styles.view1}>
          <Text style={[styles.text1, {color: colors.textPrimary}]}>
            {fullName}
          </Text>
          <Text style={[styles.text2, {color: colors.textSecondary}]}>
            {p?.identifiantDsi || '—'}
          </Text>
        </View>
        <Icon name="ChevronRightIcon" size={20} color={colors.textMuted} />
      </Pressable>

      <SettingsGroup>
        <SettingsRow
          icon="UserIcon"
          title={t('settings.sections.account.title')}
          onPress={() => setSection('account')}
          chevron
          testID="settings-row-account"
        />
        <SettingsRow
          icon="SettingsIcon"
          title={t('settings.sections.preferences.title')}
          onPress={() => setSection('preferences')}
          chevron
          testID="settings-row-preferences"
        />
        <SettingsRow
          icon="BellIcon"
          title={t('settings.sections.notifications.title')}
          disabled
          right={<SettingsBadge text={t('common.comingSoon')} />}
        />
        <SettingsRow
          icon="ShieldIcon"
          title={t('settings.sections.security.title')}
          onPress={() => setSection('security')}
          chevron
          testID="settings-row-security"
        />
      </SettingsGroup>

      <SettingsGroup>
        <SettingsRow
          icon="HelpIcon"
          title={t('settings.sections.help.title')}
          onPress={() => setSection('help')}
          chevron
          testID="settings-row-help"
        />
      </SettingsGroup>

      <SettingsGroup>
        <SettingsRow
          icon="LogoutIcon"
          title={t('settings.logout')}
          onPress={onLogout}
          danger
          testID="settings-logout"
        />
      </SettingsGroup>

      <SettingsVersionFooter />
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  pressable1: {
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  view1: {flex: 1, gap: 2},
  text1: {fontSize: 18, fontWeight: '700'},
  text2: {fontSize: 14},
});
