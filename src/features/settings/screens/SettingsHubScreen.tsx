/**
 * Paramètres généraux de l'application — page d'accueil façon WhatsApp : bloc profil
 * (photo, nom, identifiant, statut, formule) puis rubriques à deux lignes (titre + précision),
 * chacune ouvrant sa sous-page. Écran de plein droit (feature `settings`), ouvert depuis
 * n'importe quel espace avec `navigation.navigate('Settings', {from: <espace d'origine>})` :
 * le retour ramène à `from`. Visuel : SettingsKit.
 */

import React, {useCallback, useEffect, useState, useSyncExternalStore} from 'react';
import {Alert, BackHandler, Image, Pressable, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {
  logoutMember,
  memberProfileStore,
  memberSubscriptionStore,
  useMemberAvatar,
} from '@shared/store';
import {formatShortDate, planLabel, statusLabel} from '@core/utils/displayLabels';
import {SettingsVersionFooter} from '../views/SettingsVersionFooter';
import {SettingsAccountView} from '../views/SettingsAccountView';
import {SettingsPreferencesView} from '../views/SettingsPreferencesView';
import {SettingsPrivacyView} from '../views/SettingsPrivacyView';
import {SettingsNotificationsView} from '../views/SettingsNotificationsView';
import {SettingsHelpView} from '../views/SettingsHelpView';
import {Reveal, SettingsIconTile, SettingsScaffold} from '../components/SettingsKit';

type Section = 'hub' | 'account' | 'privacy' | 'notifications' | 'preferences' | 'help';
type IconName = React.ComponentProps<typeof Icon>['name'];

/** Rubrique à plat : tuile d'icône, titre, précision grise (comme la liste de WhatsApp). */
function HubRow({
  icon,
  title,
  desc,
  onPress,
  gold,
  danger,
  testID,
}: {
  icon: IconName;
  title: string;
  desc?: string;
  onPress: () => void;
  gold?: boolean;
  danger?: boolean;
  testID?: string;
}) {
  const {colors, radii} = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      testID={testID}
      android_ripple={{color: colors.blueLight}}
      style={[styles.row, {borderRadius: radii.md}]}>
      <SettingsIconTile icon={icon} gold={gold} danger={danger} />
      <View style={styles.rowTexts}>
        <Text style={[styles.rowTitle, {color: danger ? colors.dangerText : colors.textPrimary}]}>
          {title}
        </Text>
        {desc ? (
          <Text style={[styles.rowDesc, {color: colors.textSecondary}]} numberOfLines={2}>
            {desc}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function SettingsHubScreen() {
  const {t, i18n} = useTranslation();
  const {colors} = useTheme();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const lang = i18n.language?.startsWith('en') ? 'en' : 'fr';
  // Espace d'où l'on vient (Community, Academy, MemberSpace, Shop, Marketplace).
  const origin: string = route.params?.from ?? 'MemberSpace';
  const [section, setSection] = useState<Section>('hub');
  // Photo : même origine que le tiroir (une seule requête pour tous les écrans).
  const {avatarUrl, onImageError} = useMemberAvatar();
  const [photoFailed, setPhotoFailed] = useState(false);

  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
  );
  const sub = useSyncExternalStore(
    cb => memberSubscriptionStore.subscribe(() => cb()),
    () => memberSubscriptionStore.getState(),
  );

  useEffect(() => {
    memberProfileStore.load();
    memberSubscriptionStore.load();
  }, []);
  useEffect(() => {
    setPhotoFailed(false);
  }, [avatarUrl]);

  // Quitte les Paramètres et revient à l'espace d'origine.
  const leave = useCallback(() => {
    navigation.navigate(origin);
  }, [navigation, origin]);

  // Le retour Android ferme d'abord la sous-page, puis revient à l'espace d'origine.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (section !== 'hub') {
          setSection('hub');
        } else {
          leave();
        }
        return true;
      });
      return () => subscription.remove();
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
  const openMember = (screen: string) =>
    navigation.navigate('MemberSpace', {screen, initial: false});

  if (section === 'account') {
    return <SettingsAccountView onBack={toHub} />;
  }
  if (section === 'privacy') {
    return <SettingsPrivacyView onBack={toHub} />;
  }
  if (section === 'notifications') {
    return <SettingsNotificationsView onBack={toHub} />;
  }
  if (section === 'preferences') {
    return <SettingsPreferencesView onBack={toHub} />;
  }
  if (section === 'help') {
    return <SettingsHelpView onBack={toHub} />;
  }

  const p = profile.data;
  const s = sub.data;
  const fullName = p ? `${p.prenom} ${p.nom}`.trim() : '—';
  const initials = `${p?.prenom?.[0] || 'D'}${p?.nom?.[0] || ''}`.toUpperCase();
  const showPhoto = Boolean(avatarUrl) && !photoFailed;

  const subscriptionDesc = s
    ? s.dateFin
      ? `${planLabel(t, s.formule)} · ${t('settings.hub.expires', {
          date: formatShortDate(s.dateFin, lang),
          defaultValue: 'expire le {{date}}',
        })}`
      : `${planLabel(t, s.formule)} · ${statusLabel(t, s.statut)}`
    : t('settings.hub.subscriptionDesc', {defaultValue: 'Formule, échéance et renouvellements'});
  const referralDesc = p?.codeParrainagePersonnel
    ? t('settings.hub.referralCode', {code: p.codeParrainagePersonnel, defaultValue: 'Mon code : {{code}}'})
    : t('settings.hub.referralDesc', {defaultValue: 'Invitez vos proches et gagnez des DSI'});

  return (
    <SettingsScaffold
      title={t('settings.title')}
      onBack={leave}
      onInfo={() => setSection('help')}
      backLabel={t('settings.back')}
      infoLabel={t('settings.hub.help', {defaultValue: 'Aide et à propos'})}
      testID="screen-settings">
      {/* Bloc profil */}
      <Reveal>
        <Pressable
          onPress={() => openMember('MemberProfile')}
          accessibilityRole="button"
          accessibilityLabel={t('settings.viewProfile')}
          testID="settings-profile"
          style={styles.profile}>
          <View style={[styles.halo, {backgroundColor: colors.goldLight, borderColor: colors.goldBorder}]}>
            <View style={[styles.photo, {backgroundColor: colors.bluePrimary, borderColor: colors.goldPrestige}]}>
              {showPhoto ? (
                <Image
                  source={{uri: avatarUrl as string}}
                  style={styles.photoImage}
                  resizeMode="cover"
                  onError={() => {
                    setPhotoFailed(true);
                    onImageError();
                  }}
                />
              ) : (
                <Text style={[styles.initials, {color: colors.goldPrestige}]}>{initials}</Text>
              )}
            </View>
          </View>
          <Text style={[styles.name, {color: colors.textPrimary}]} numberOfLines={2}>
            {fullName}
          </Text>
          <Text style={[styles.dsiId, {color: colors.textSecondary}]}>{p?.identifiantDsi || '—'}</Text>
          <View style={styles.chips}>
            {p?.statut ? (
              <View style={[styles.chip, {backgroundColor: colors.successBg, borderColor: colors.successBorder}]}>
                <View style={[styles.dot, {backgroundColor: colors.success}]} />
                <Text style={[styles.chipText, {color: colors.success}]}>{statusLabel(t, p.statut)}</Text>
              </View>
            ) : null}
            {s?.formule ? (
              <View style={[styles.chip, {backgroundColor: colors.goldLight, borderColor: colors.goldBorder}]}>
                <Icon name="SubscriptionIcon" size={14} color={colors.goldPrestige} />
                <Text style={[styles.chipText, {color: colors.goldText}]}>{planLabel(t, s.formule)}</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.edit, {color: colors.goldText}]}>
            {t('settings.hub.editProfile', {defaultValue: 'Modifier le profil'})}
          </Text>
        </Pressable>
      </Reveal>

      {/* Rubriques */}
      <View style={styles.list}>
        {(
          [
            {
              id: 'subscription',
              icon: 'SubscriptionIcon',
              gold: true,
              title: t('rooms.subscription'),
              desc: subscriptionDesc,
              onPress: () => openMember('MemberSubscription'),
            },
            {
              id: 'account',
              icon: 'UserIcon',
              title: t('settings.sections.account.title'),
              desc: t('settings.hub.accountDesc', {defaultValue: 'WhatsApp, e-mail, pays, session'}),
              onPress: () => setSection('account'),
            },
            {
              id: 'privacy',
              icon: 'ShieldIcon',
              title: t('settings.hub.privacy', {defaultValue: 'Confidentialité'}),
              desc: t('settings.hub.privacyDesc', {defaultValue: 'Dernière connexion, messages privés, appels'}),
              onPress: () => setSection('privacy'),
            },
            {
              id: 'chats',
              icon: 'ChatIcon',
              title: t('settings.hub.chats', {defaultValue: 'Discussions'}),
              desc: t('settings.hub.chatsDesc', {defaultValue: 'Thème et fond des discussions'}),
              onPress: () => navigation.navigate('Community', {screen: 'ChatTheme', initial: false}),
            },
            {
              id: 'notifications',
              icon: 'BellIcon',
              title: t('settings.hub.notifications', {defaultValue: 'Notifications'}),
              desc: t('settings.hub.notificationsDesc', {defaultValue: 'Messages, appels, espaces et alertes'}),
              onPress: () => setSection('notifications'),
            },
            {
              id: 'referral',
              icon: 'ReferralIcon',
              gold: true,
              title: t('rooms.referral'),
              desc: referralDesc,
              onPress: () => openMember('MemberReferral'),
            },
            {
              id: 'preferences',
              icon: 'SunIcon',
              title: t('settings.hub.appearance', {defaultValue: 'Apparence et langue'}),
              desc: t('settings.hub.appearanceDesc', {defaultValue: 'Thème, langue, animations'}),
              onPress: () => setSection('preferences'),
            },
            {
              id: 'help',
              icon: 'HelpIcon',
              title: t('settings.hub.help', {defaultValue: 'Aide et à propos'}),
              desc: t('settings.hub.helpDesc', {defaultValue: 'Assistance, réseaux, version'}),
              onPress: () => setSection('help'),
            },
          ] as {id: string; icon: IconName; gold?: boolean; title: string; desc: string; onPress: () => void}[]
        ).map((row, i) => (
          <Reveal key={row.id} index={i + 1}>
            <HubRow
              icon={row.icon}
              gold={row.gold}
              title={row.title}
              desc={row.desc}
              onPress={row.onPress}
              testID={`settings-row-${row.id}`}
            />
          </Reveal>
        ))}
        <Reveal index={9}>
          <HubRow
            icon="LogoutIcon"
            danger
            title={t('settings.logout')}
            onPress={onLogout}
            testID="settings-logout"
          />
        </Reveal>
      </View>

      <SettingsVersionFooter />
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  profile: {alignItems: 'center', paddingTop: 4, paddingBottom: 8, gap: 4},
  halo: {
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  photo: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoImage: {width: '100%', height: '100%'},
  initials: {fontFamily: 'Fraunces-Bold', fontSize: 40},
  name: {fontFamily: 'Fraunces-Bold', fontSize: 28, lineHeight: 36, textAlign: 'center'},
  dsiId: {fontSize: 16},
  chips: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8},
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {width: 7, height: 7, borderRadius: 3.5},
  chipText: {fontSize: 13, fontWeight: '700'},
  edit: {fontSize: 14, fontWeight: '700', marginTop: 10},
  list: {gap: 2, marginTop: 6},
  row: {flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12, paddingHorizontal: 8, minHeight: 72},
  rowTexts: {flex: 1, gap: 2},
  rowTitle: {fontSize: 18, lineHeight: 24},
  rowDesc: {fontSize: 14, lineHeight: 20},
});
