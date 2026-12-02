/**
 * Profil membre — données Worker Paiement uniquement (L3d).
 */

import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Animated,
  useWindowDimensions,
  type GestureResponderEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import {useNavigation} from '@react-navigation/native';
import {Text, useTheme, Icon} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {
  memberProfileStore,
  memberSubscriptionStore,
  referralStore,
  useMemberAvatar,
} from '@shared/store';
import {MemberCard} from '../../../components/MemberCard';
import {useMemberCardData} from '../../../components/useMemberCardData';
import {CommunityProfileCard} from '../components/CommunityProfileCard';
import {ProfileHero} from '../components/ProfileHero';
import {changeProfilePhoto} from '../profilePhotoActions';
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
  const {colors, radii, glass} = useTheme();
  const {width: screenW} = useWindowDimensions();
  const cardWidth = Math.min(screenW - 32, 420);
  const navigation = useNavigation<any>();
  const lang = i18n.language?.startsWith('en') ? 'en' : 'fr';

  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
  );
  const ref = useSyncExternalStore(
    referralStore.subscribe,
    () => referralStore.getState(),
  );

  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
  const {card} = useMemberCardData();
  const {avatarUrl, onImageError} = useMemberAvatar();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Photo qui grandit : 0 = rond, 1 = pleine largeur (voir ProfileHero).
  const expand = useRef(new Animated.Value(0)).current;
  const expandNow = useRef(0);
  const scrollY = useRef(0);
  const touchStartY = useRef(0);
  const touchStartExpand = useRef(0);
  const PULL = 260;

  const setExpand = (v: number) => {
    expandNow.current = v;
    expand.setValue(v);
  };
  const settle = (to: number) => {
    expandNow.current = to;
    Animated.timing(expand, {toValue: to, duration: 220, useNativeDriver: false}).start();
  };
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
  };
  const onTouchStart = (e: GestureResponderEvent) => {
    expand.stopAnimation(v => {
      expandNow.current = v;
    });
    touchStartY.current = e.nativeEvent.pageY;
    touchStartExpand.current = expandNow.current;
  };
  const onTouchMove = (e: GestureResponderEvent) => {
    const y = e.nativeEvent.pageY;
    const dy = y - touchStartY.current;
    if (scrollY.current > 0 && dy > 0) {
      // On remonte la page : le geste ne compte qu'à partir du haut.
      touchStartY.current = y;
      touchStartExpand.current = expandNow.current;
      return;
    }
    if (dy > 0 && scrollY.current <= 0) {
      setExpand(clamp01(touchStartExpand.current + dy / PULL));
    } else if (dy < 0 && touchStartExpand.current > 0) {
      setExpand(clamp01(touchStartExpand.current + dy / PULL));
    }
  };
  const onTouchEnd = () => {
    const v = expandNow.current;
    if (v > 0 && v < 1) {
      settle(v > 0.4 ? 1 : 0);
    }
  };
  const onTogglePhoto = () => settle(expandNow.current > 0.5 ? 0 : 1);

  const onChangePhoto = async () => {
    setPhotoError('');
    setPhotoBusy(true);
    try {
      const errorKey = await changeProfilePhoto();
      if (errorKey) {
        setPhotoError(t(errorKey));
      }
    } finally {
      setPhotoBusy(false);
    }
  };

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
      overScrollMode="never"
      scrollEventThrottle={16}
      onScroll={onScroll}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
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
      <ProfileHero
        expand={expand}
        name={`${p.prenom} ${p.nom}`.trim() || t('profile.memberDefault')}
        initials={initials}
        avatarUrl={avatarUrl}
        statusLabel={statusLabel}
        active={p.statut === 'active'}
        busy={photoBusy}
        errorText={photoError}
        onToggle={onTogglePhoto}
        onChangePhoto={onChangePhoto}
        onImageError={onImageError}
      />

      {/* Carte membre */}
      <View style={styles.cardBlock}>
        {card ? (
          <MemberCard profile={card} width={cardWidth} />
        ) : null}
        <Pressable
          onPress={() => navigation.navigate('MemberCard')}
          accessibilityRole="button"
          style={[styles.seeCard, {backgroundColor: colors.bluePrimary, borderRadius: radii.md}]}
          testID="see-my-card">
          <Text style={[styles.seeCardText, {color: colors.textOnPrimary}]}>
            {t('profile.card.see', {defaultValue: 'Voir ma carte'})}
          </Text>
        </Pressable>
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
        <View style={styles.view12}>
          <Text style={[styles.text1, {color: colors.textMuted}]}>{t('profile.level')}</Text>
          <Text style={[styles.text2, {color: colors.textPrimary}]}>{levelLabel}</Text>
        </View>
      </View>

      {/* Communauté */}
      <CommunityProfileCard suggestedDisplayName={p.prenom || ''} />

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
            {label: t('rooms.settings'), screen: 'Settings', icon: 'SettingsIcon' as const},
          ] as const
        ).map(item => (
          <Pressable
            key={item.screen}
            onPress={() =>
              item.screen === 'Settings'
                ? navigation.getParent()?.navigate('Settings', {from: 'MemberSpace'})
                : navigation.navigate(item.screen)
            }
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
  cardBlock: {alignItems: 'center', gap: 12},
  seeCard: {alignSelf: 'stretch', alignItems: 'center', paddingVertical: 13},
  seeCardText: {fontSize: 15, fontWeight: '700'},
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
