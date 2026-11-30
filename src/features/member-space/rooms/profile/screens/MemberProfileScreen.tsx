/**
 * Profil membre — données Worker Paiement uniquement (L3d).
 */

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import {useNavigation} from '@react-navigation/native';
import {Text, useTheme, Icon, MemberAvatar} from '@shared/designsystem';
import {PageHeader} from '../../../components/PageHeader';
import {useTranslation} from '@shared/i18n';
import {
  memberProfileStore,
  memberSubscriptionStore,
  referralStore,
} from '@shared/store';
import {MemberCard} from '../../../components/MemberCard';
import {CommunityProfileCard} from '../components/CommunityProfileCard';
import {referralLevel} from '@core/utils/referralLevel';
import {countryLabel} from '@core/data/countries';

function CopyRow({
  label,
  value,
  copiedKey,
  onCopy,
}: {
  label: string;
  value: string;
  copiedKey: string | null;
  onCopy: (key: string, v: string) => void;
}) {
  const {t} = useTranslation();
  const {colors, radii} = useTheme();
  const copied = copiedKey === label;
  return (
    <View
      style={[
        styles.view1,
        {borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderLight},
      ]}>
      <View style={styles.view2}>
        <Text style={[styles.text1, {color: colors.textMuted}]}>{label}</Text>
        <Text style={[styles.text2, {color: colors.textPrimary}]}>
          {value}
        </Text>
      </View>
      <Pressable
        onPress={() => onCopy(label, value)}
        accessibilityLabel={`${copied ? t('profile.copied') : t('profile.copy')} : ${label}`}
        style={[
          styles.pressable1,
          {borderRadius: radii.md, borderColor: colors.borderLight, backgroundColor: colors.bgSurfaceAlt},
        ]}>
        <Icon
          name={copied ? 'CheckIcon' : 'CopyIcon'}
          size={18}
          color={copied ? colors.success : colors.textSecondary}
        />
      </Pressable>
    </View>
  );
}

export function MemberProfileScreen() {
  const {t, i18n} = useTranslation();
  const {colors, radii, glass, elevation} = useTheme();
  const navigation = useNavigation<any>();
  const lang = i18n.language?.startsWith('en') ? 'en' : 'fr';

  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
  );
  const sub = useSyncExternalStore(
    cb => memberSubscriptionStore.subscribe(() => cb()),
    () => memberSubscriptionStore.getState(),
  );
  const ref = useSyncExternalStore(
    referralStore.subscribe,
    () => referralStore.getState(),
  );

  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    memberProfileStore.load();
    memberSubscriptionStore.load();
    referralStore.load();
  }, []);

  const onCopy = async (key: string, v: string) => {
    try {
      Clipboard.setString(v);
      setCopied(key);
      setCopyError(false);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopyError(true);
      setTimeout(() => setCopyError(false), 4000);
    }
  };

  if (profile.status === 'loading' && !profile.data) {
    return (
      <View style={[styles.center, styles.view3]} testID="profile-skeleton">
        <ActivityIndicator color={colors.bluePrimary} />
        <Text style={[styles.text3, {color: colors.textSecondary}]}>
          {t('profile.loading')}
        </Text>
      </View>
    );
  }

  if (profile.status === 'error' && !profile.data) {
    return (
      <View style={[styles.center, styles.view3]} testID="profile-error">
        <Text style={[styles.text4, {color: colors.error}]}>
          {t('profile.errorTitle')}
        </Text>
        <Pressable
          onPress={() => { memberProfileStore.load({force: true}); }}
          style={[styles.btn, styles.pressable2, {backgroundColor: colors.bluePrimary}]}>
          <Text style={[styles.text5, {color: colors.textOnPrimary}]}>{t('common.retry')}</Text>
        </Pressable>
      </View>
    );
  }

  const p = profile.data!;
  const actifs =
    typeof ref.data?.filleulsDirectsActifs === 'number'
      ? ref.data.filleulsDirectsActifs
      : null;
  const levelInfo =
    typeof actifs === 'number' ? referralLevel(actifs) : null;
  const levelLabel = levelInfo
    ? t(`referral.levels.${levelInfo.level}`, {
        defaultValue: levelInfo.level,
      })
    : '—';
  const subActive =
    (sub.data?.statut || '').toLowerCase() === 'active' ||
    (sub.data?.statut || '').toLowerCase() === 'actif';
  const statusKey = `profile.status.${p.statut}`;
  const statusLabel = t(statusKey, {defaultValue: String(p.statut)});
  const np = t('profile.notProvided');
  const initials = `${(p.prenom || 'M')[0]}${(p.nom || 'E')[0]}`.toUpperCase();
  const pays =
    p.pays && p.pays.length === 2
      ? countryLabel(p.pays, lang as 'fr' | 'en')
      : p.pays || np;

  return (
    <ScrollView
      style={styles.scrollView1}
      contentContainerStyle={styles.scrollView2}
      refreshControl={
        <RefreshControl
          refreshing={profile.status === 'loading'}
          onRefresh={() => {
            memberProfileStore.load({force: true});
            memberSubscriptionStore.load({force: true});
            referralStore.load();
          }}
        />
      }
      testID="screen-profile">
      <PageHeader
        title={t('profile.title')}
        subtitle={t('profile.subtitle')}
        icon="UserIcon"
      />

      {/* Héros */}
      <View
        style={[
          styles.view4,
          {backgroundColor: colors.bgDarkPremium, borderColor: colors.goldBorder, borderRadius: radii.lg, shadowColor: elevation.shadowColor, elevation: elevation.card},
        ]}>
        <MemberAvatar initials={initials} size="lg" />
        <View style={styles.view5}>
          <Text
            style={[styles.text6, {color: colors.textOnDark}]}>
            {`${p.prenom} ${p.nom}`.trim() || t('profile.memberDefault')}
          </Text>
          <View style={styles.view6}>
            <View
              style={[
                styles.view7,
                {backgroundColor:
                  p.statut === 'active'
                    ? colors.statusActiveOnDarkBg
                    : colors.statusInactiveOnDarkBg, borderColor:
                  p.statut === 'active'
                    ? colors.statusActiveOnDarkBorder
                    : colors.statusInactiveOnDarkBorder},
              ]}>
              <View
                style={[
                  styles.view8,
                  {backgroundColor:
                    p.statut === 'active'
                      ? colors.statusActiveOnDarkText
                      : colors.textOnDark},
                ]}
              />
              <Text
                style={[
                  styles.text7,
                  {color:
                    p.statut === 'active'
                      ? colors.statusActiveOnDarkText
                      : colors.textOnDark},
                ]}>
                {statusLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <MemberCard
        profile={{
          identifiantDsi: p.identifiantDsi,
          nom: p.nom,
          prenom: p.prenom,
          codeParrainage: p.codeParrainagePersonnel,
          levelLabel: levelInfo ? levelLabel : null,
          language: lang as 'fr' | 'en',
        }}
        subscriptionActive={subActive}
      />

      {/* Profil communautaire : création et photo, uniquement ici */}
      <CommunityProfileCard suggestedDisplayName={p.prenom || ''} />

      {/* Chiffre clé — niveau seul : fond glass puis or 12 % par-dessus */}
      <View
        style={[
          styles.card,
          styles.view9,
          {backgroundColor: glass.bg, borderColor: colors.goldBorder, borderRadius: radii.lg},
        ]}>
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, {backgroundColor: colors.goldHalo12}]}
        />
        <Text style={[styles.text8, {color: colors.textMuted}]}>
          {t('profile.level')}
        </Text>
        <Text
          style={[styles.text9, {color: colors.textPrimary}]}>
          {levelLabel}
        </Text>
      </View>

      {/* Profil communautaire — grisé, bientôt disponible */}
      <View
        style={[
          styles.card,
          styles.view10,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}
        testID="profile-community-soon">
        <Text style={[styles.text4, {color: colors.textPrimary}]}>
          {t('communityProfile.title')}
        </Text>
        <Text style={[styles.text10, {color: colors.textSecondary}]}>
          {t('common.comingSoon')}
        </Text>
      </View>

      {/* Identité */}
      <View
        style={[
          styles.card,
          styles.view11,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}>
        <Text style={[styles.text11, {color: colors.textPrimary}]}>
          {t('profile.personalTitle')}
        </Text>
        <CopyRow copiedKey={copied} label={t('profile.lastName')} value={p.nom || np} onCopy={onCopy} />
        <CopyRow copiedKey={copied} label={t('profile.firstName')} value={p.prenom || np} onCopy={onCopy} />
        <CopyRow copiedKey={copied} label={t('profile.email')} value={p.email || np} onCopy={onCopy} />
        <CopyRow copiedKey={copied} label={t('profile.whatsapp')} value={p.whatsapp || np} onCopy={onCopy} />
        <View style={styles.view12}>
          <Text style={[styles.text1, {color: colors.textMuted}]}>{t('profile.country')}</Text>
          <Text style={[styles.text2, {color: colors.textPrimary}]}>
            {pays}
          </Text>
        </View>
      </View>

      {/* Compte DSI */}
      <View
        style={[
          styles.card,
          styles.view11,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}>
        <Text style={[styles.text11, {color: colors.textPrimary}]}>
          {t('profile.dsiTitle')}
        </Text>
        <CopyRow copiedKey={copied} label={t('profile.dsiId')} value={p.identifiantDsi} onCopy={onCopy} />
        <CopyRow
          copiedKey={copied}
          label={t('profile.referralCode')}
          value={p.codeParrainagePersonnel || np}
          onCopy={onCopy}
        />
      </View>

      {copyError ? (
        <Text style={[styles.text12, {color: colors.dangerText}]}>{t('profile.copyError')}</Text>
      ) : null}

      {/* Raccourcis */}
      <View style={styles.view13}>
        <Text style={[styles.text4, {color: colors.textPrimary}]}>
          {t('profile.shortcutsTitle')}
        </Text>
        {(
          [
            {label: t('rooms.referral'), screen: 'MemberReferral', icon: 'ReferralIcon' as const},
            {label: t('rooms.subscription'), screen: 'MemberSubscription', icon: 'SubscriptionIcon' as const},
            {label: t('rooms.settings'), screen: 'MemberSettings', icon: 'SettingsIcon' as const},
          ] as const
        ).map(item => (
          <Pressable
            key={item.screen}
            onPress={() => navigation.navigate(item.screen)}
            style={[
              styles.pressable3,
              {borderRadius: radii.md, backgroundColor: colors.bgSurfaceAlt, borderColor: colors.borderLight},
            ]}>
            <Icon name={item.icon} size={20} color={colors.textSecondary} />
            <Text style={[styles.text13, {color: colors.textPrimary}]}>
              {item.label}
            </Text>
            <Icon name="ArrowRightIcon" size={18} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  card: {borderWidth: 1, padding: 16},
  btn: {paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8},
  view1: {flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 8},
  view2: {flex: 1},
  text1: {fontSize: 12},
  text2: {fontSize: 15.2, fontWeight: '600'},
  pressable1: {
    width: 38,
    height: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  view3: {padding: 24},
  text3: {marginTop: 12},
  text4: {fontWeight: '700'},
  pressable2: {marginTop: 12},
  text5: {fontWeight: '600'},
  scrollView1: {flex: 1, backgroundColor: 'transparent'},
  scrollView2: {padding: 16, paddingBottom: 32, gap: 20},
  view4: {
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 17.6,
  },
  view5: {flex: 1, gap: 9.6},
  text6: {fontFamily: 'Fraunces-SemiBold', fontSize: 25.6, lineHeight: 29.4},
  view6: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  view7: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  view8: {width: 7, height: 7, borderRadius: 4},
  text7: {fontSize: 12.8, fontWeight: '600'},
  view9: {minHeight: 80, padding: 16, overflow: 'hidden'},
  text8: {fontSize: 12, fontWeight: '500'},
  text9: {fontFamily: 'Fraunces-SemiBold', fontSize: 17.6, marginTop: 4},
  view10: {paddingHorizontal: 24, paddingVertical: 20, gap: 8, opacity: 0.55},
  text10: {fontSize: 13.6},
  view11: {paddingHorizontal: 24, paddingVertical: 20},
  text11: {fontWeight: '700', marginBottom: 8},
  view12: {paddingVertical: 12},
  text12: {fontSize: 13.1},
  view13: {gap: 8},
  pressable3: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14.4,
    borderWidth: 1,
  },
  text13: {flex: 1, fontSize: 14.4, fontWeight: '600'},
});
