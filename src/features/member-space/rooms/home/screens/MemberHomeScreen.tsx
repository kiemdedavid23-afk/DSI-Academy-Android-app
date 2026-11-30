/**
 * Accueil membre — fidélité MemberHomeScreen.css + DashboardCards + JSX site.
 * Carte verre (glass), Bonjour + prénom séparés, solde Fraunces, badge abonnement,
 * total gagné, hero, 3 actions rapides, feuille Continuer / Activité / Favoris.
 * Boutons Continuer vides naviguent vers piles Academy (placeholders).
 */

import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Text, useTheme, Icon} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {
  memberProfileStore,
  memberSubscriptionStore,
  continueStore,
  favoritesStore,
  type ContinueEntry,
  type FavoriteItem,
} from '@shared/store';
import {computeSubscription} from '@core/utils/subscription';
import {withdrawalStatusMeta} from '@core/utils/withdrawalStatusMeta';
import {useSyncExternalStore} from 'react';
import {
  loadHomeDashboard,
  memberBalanceStore,
  memberWithdrawalsStore,
} from '../store/homeDashboardStore';
import type {MemberSpaceStackParamList} from '@app/navigation/house-stacks/MemberSpaceStack';

type Nav = NativeStackNavigationProp<MemberSpaceStackParamList>;

type QuickRoom = 'MemberWithdrawals' | 'MemberReferral' | 'MemberDsiHoldings';

const QUICK: {screen: QuickRoom; labelKey: string; icon: 'WithdrawalsIcon' | 'ReferralIcon' | 'DsiIcon'}[] = [
  {screen: 'MemberWithdrawals', labelKey: 'rooms.withdrawals', icon: 'WithdrawalsIcon'},
  {screen: 'MemberReferral', labelKey: 'rooms.referral', icon: 'ReferralIcon'},
  {screen: 'MemberDsiHoldings', labelKey: 'rooms.dsiHoldings', icon: 'DsiIcon'},
];

function HomeSkeleton({colors, glass}: {colors: any; glass: any}) {
  const block = (w: number | string, h: number, r = 6) => (
    <View
      style={{
        width: w as any,
        height: h,
        borderRadius: r,
        backgroundColor: colors.skeletonBase,
      }}
    />
  );
  return (
    <View style={styles.view1} testID="home-skeleton">
      <View style={[styles.glassCard, styles.view2, {backgroundColor: glass.bg, borderColor: glass.border}]}>
        {block(64, 12)}
        {block(140, 24)}
        {block(110, 11)}
        {block(160, 40)}
        {block(210, 26, 999)}
        {block('100%', 12)}
      </View>
      <View style={styles.view3}>
        {[0, 1, 2].map(i => (
          <View
            key={i}
            style={[styles.glassCard, styles.view4, {backgroundColor: glass.bg, borderColor: glass.border}]}>
            {block(24, 24, 12)}
            {block(56, 11)}
          </View>
        ))}
      </View>
      {[0, 1].map(i => (
        <View
          key={i}
          style={[styles.glassCard, styles.view2, {backgroundColor: glass.bg, borderColor: glass.border}]}>
          {block(90, 14)}
          {block('100%', 44)}
        </View>
      ))}
    </View>
  );
}

export function MemberHomeScreen() {
  const {t, i18n} = useTranslation();
  const {colors, radii, glass, elevation} = useTheme();
  const navigation = useNavigation<Nav>();
  const {height: screenH} = useWindowDimensions();
  const [continueEntry, setContinueEntry] = useState<ContinueEntry | null>(null);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
    () => memberProfileStore.getState(),
  );
  const balance = useSyncExternalStore(
    cb => memberBalanceStore.subscribe(() => cb()),
    () => memberBalanceStore.getState(),
    () => memberBalanceStore.getState(),
  );
  const subscription = useSyncExternalStore(
    cb => memberSubscriptionStore.subscribe(() => cb()),
    () => memberSubscriptionStore.getState(),
    () => memberSubscriptionStore.getState(),
  );
  const withdrawals = useSyncExternalStore(
    cb => memberWithdrawalsStore.subscribe(() => cb()),
    () => memberWithdrawalsStore.getState(),
    () => memberWithdrawalsStore.getState(),
  );

  const load = useCallback(async () => {
    await loadHomeDashboard();
    try {
      const entry = await continueStore.get();
      setContinueEntry(entry);
    } catch {
      setContinueEntry(null);
    }
    try {
      const favs =
        typeof (favoritesStore as any).list === 'function'
          ? (favoritesStore as any).list()
          : (favoritesStore as any).getState?.()?.data ?? [];
      setFavorites(Array.isArray(favs) ? favs.slice(0, 5) : []);
    } catch {
      setFavorites([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const loading =
    (profile.status === 'loading' || balance.status === 'loading') &&
    !profile.data &&
    !balance.data;
  const error =
    profile.status === 'error' || balance.status === 'error'
      ? profile.error ?? balance.error ?? t('common.error')
      : null;

  const prenom =
    profile.data?.prenom ||
    profile.data?.nom ||
    t('dashboard.welcomeDefault');

  const sub = computeSubscription(subscription.data);
  const subState: 'active' | 'expired' | 'none' = sub.state;
  const subEndIso =
    sub.state === 'active' || sub.state === 'expired'
      ? sub.fin.toISOString()
      : null;

  const formatDate = (iso?: string | null) => {
    if (!iso) {
      return null;
    }
    try {
      const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
      return new Date(iso).toLocaleDateString(locale);
    } catch {
      return null;
    }
  };

  const soldeValue = balance.data?.soldeDsiActuel ?? 0;
  const totalValue = balance.data?.totalDsiGagnes ?? 0;

  const badgeLabel = {
    active: t('drawer.badgeActive'),
    expired: t('drawer.badgeExpired'),
    none: t('drawer.badgeNone'),
  }[subState];

  const finTexte =
    subEndIso && subState !== 'none'
      ? t('home.subscriptionEnd', {date: formatDate(subEndIso) ?? ''})
      : null;

  const heroMinH = Math.max(416, screenH - 64 - 72 - 24 - 48);

  const go = (screen: QuickRoom) => {
    navigation.navigate(screen);
  };

  // Continuer vide → piles Academy (placeholders tant que les maisons ne sont pas branchées)
  const goLibrary = () => {
    // navigation vers tab Academy si possible
    const parent = navigation.getParent?.();
    if (parent) {
      parent.navigate('Academy' as never);
    }
  };
  const goFormations = () => {
    const parent = navigation.getParent?.();
    if (parent) {
      parent.navigate('Academy' as never);
    }
  };

  const recent = (withdrawals.data?.retraits ?? []).slice(0, 5);

  if (loading) {
    return <HomeSkeleton colors={colors} glass={glass} />;
  }

  return (
    <View style={styles.fill} testID="member-home">
      <ScrollView
        contentContainerStyle={styles.scrollView1}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {error ? (
          <View
            style={[styles.glassCard, styles.view5, {backgroundColor: glass.bg, borderColor: glass.border}]}>
            <Text style={[styles.text1, {color: colors.textSecondary}]}>
              {String(error)}
            </Text>
            <Pressable
              onPress={load}
              style={[
                styles.retryBtn,
                {
                  backgroundColor: colors.bgDarkPremium,
                  borderColor: colors.goldBorder,
                },
              ]}
              accessibilityRole="button">
              <Text style={[styles.text2, {color: colors.goldPrestige}]}>
                {t('common.retry')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Hero */}
            <View style={[styles.hero, styles.view6, {minHeight: heroMinH}]}>
              {/* Carte verre greeting */}
              <View
                style={[
                  styles.glassCard,
                  styles.view7,
                  {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg, shadowColor: glass.shadowColor, shadowOffset: {width: 0, height: 8}, elevation: elevation.card},
                ]}>
                <View style={styles.view8}>
                  <Text
                    style={[styles.text3, {color: colors.homeGold}]}>
                    {t('drawer.hello')}
                  </Text>
                  <Text
                    style={[styles.text4, {color: colors.textPrimary}]}>
                    {prenom}
                  </Text>
                </View>

                <View style={styles.view9}>
                  <Text
                    style={[styles.text5, {color: colors.textSecondary}]}>
                    {t('home.balanceTitle')}
                  </Text>
                  <View style={styles.view10}>
                    <Text
                      style={[styles.text6, {color: colors.textPrimary, fontVariant: ['lining-nums']}]}>
                      {soldeValue}
                    </Text>
                    <Text
                      style={[styles.text7, {color: colors.homeGold}]}>
                      DSI
                    </Text>
                  </View>
                </View>

                <View style={styles.view11}>
                  <View
                    style={[
                      styles.badge,
                      subState === 'active' && [styles.view12, {backgroundColor: colors.goldLight, borderColor: colors.goldBorder}],
                      subState === 'expired' && {
                        backgroundColor: colors.badgeExpiredBg,
                      },
                      subState === 'none' && {
                        backgroundColor: colors.badgeNoneBg,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.text5,
                        {color:
                          subState === 'active'
                            ? colors.badgeActiveText
                            : subState === 'expired'
                              ? colors.badgeExpiredText
                              : colors.badgeNoneText},
                      ]}>
                      {badgeLabel}
                      {finTexte ? ` · ${finTexte}` : ''}
                    </Text>
                  </View>
                  <View
                    style={styles.view13}>
                    <Text style={[styles.text8, {color: colors.textSecondary}]}>
                      {t('home.totalEarnedTitle')}
                    </Text>
                    <Text
                      style={[styles.text9, {color: colors.textPrimary}]}>
                      {totalValue} DSI
                    </Text>
                  </View>
                </View>
              </View>

              {/* 3 actions rapides en bas du hero */}
              <View style={[styles.actions, styles.view14]}>
                {QUICK.map(q => (
                  <Pressable
                    key={q.screen}
                    onPress={() => go(q.screen)}
                    style={[
                      styles.action,
                      {
                        backgroundColor: glass.bg,
                        borderColor: glass.border,
                        borderRadius: radii.lg,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={t(q.labelKey)}
                    android_ripple={{color: colors.blueLight}}
                    testID={`home-quick-${q.screen}`}>
                    <View style={styles.view15}>
                      <Icon name={q.icon} size={24} color={colors.textPrimary} />
                    </View>
                    <Text
                      style={[styles.text10, {color: colors.textPrimary}]}
                      numberOfLines={2}>
                      {t(q.labelKey)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Feuille de cartes */}
            <View style={styles.view16}>
              {/* Continuer */}
              <View
                style={[
                  styles.glassCard,
                  styles.view17,
                  {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
                ]}>
                <Text
                  style={[styles.text11, {color: colors.textPrimary}]}>
                  {t('premium.continueTitle')}
                </Text>
                {!continueEntry ? (
                  <>
                    <Text style={[styles.text12, {color: colors.textSecondary}]}>
                      {t('premium.continueEmpty')}
                    </Text>
                    <View style={styles.view18}>
                      <Pressable
                        onPress={goLibrary}
                        style={[
                          styles.btnAction,
                          styles.pressable1,
                          {backgroundColor: colors.bgSurfaceAlt, borderColor: colors.borderLight},
                        ]}
                        accessibilityRole="button"
                        testID="continue-library">
                        <Text
                          style={[styles.text13, {color: colors.textPrimary}]}>
                          {t('houses.library')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={goFormations}
                        style={[
                          styles.btnAction,
                          styles.pressable1,
                          {backgroundColor: colors.bgDarkPremium, borderColor: colors.goldBorder},
                        ]}
                        accessibilityRole="button"
                        testID="continue-formations">
                        <Text
                          style={[styles.text13, {color: colors.goldPrestige}]}>
                          {t('houses.formations')}
                        </Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <View style={styles.view19}>
                    <Text style={[styles.text2, {color: colors.textPrimary}]}>
                      {continueEntry.title}
                    </Text>
                    {continueEntry.house ? (
                      <Text style={[styles.text14, {color: colors.textSecondary}]}>
                        {continueEntry.house}
                      </Text>
                    ) : null}
                    {typeof continueEntry.progress === 'number' ? (
                      <View
                        style={[styles.view20, {backgroundColor: colors.bgSurfaceAlt}]}>
                        <View
                          style={[
                            styles.view21,
                            {width: `${Math.min(100, continueEntry.progress)}%`, backgroundColor: colors.goldPrestige},
                          ]}
                        />
                      </View>
                    ) : null}
                    <Pressable
                      onPress={() => {
                        /* placeholder: ouvrir le contenu */
                      }}
                      style={[
                        styles.btnAction,
                        styles.pressable2,
                        {backgroundColor: colors.bgDarkPremium, borderColor: colors.goldBorder},
                      ]}
                      accessibilityRole="button">
                      <Text
                        style={[styles.text13, {color: colors.goldPrestige}]}>
                        {t('premium.continueCta')}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>

              {/* Activité récente */}
              <View
                style={[
                  styles.glassCard,
                  styles.view17,
                  {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
                ]}>
                <Text
                  style={[styles.text11, {color: colors.textPrimary}]}>
                  {t('home.recentActivity', {defaultValue: 'Activité récente'})}
                </Text>
                {recent.length === 0 ? (
                  <Text style={[styles.text15, {color: colors.textSecondary}]}>
                    {t('home.activityEmpty', {
                      defaultValue: 'Aucune activité récente',
                    })}
                  </Text>
                ) : (
                  recent.map(w => {
                    const meta = withdrawalStatusMeta(w.statut);
                    return (
                      <View
                        key={w.idRetrait}
                        style={styles.view22}>
                        <Text
                          style={[styles.text16, {color: colors.textPrimary}]}
                          numberOfLines={1}>
                          {`${t('rooms.withdrawals')} · ${new Intl.NumberFormat(
                            i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR',
                          ).format(w.montantDsiDemande)} DSI`}
                        </Text>
                        <Text
                          style={[styles.text17, {color: colors.textSecondary}]}>
                          {formatDate(w.dateDemande) ?? ''}
                        </Text>
                        <Text
                          style={[
                            styles.text18,
                            {color: meta.isRejected
                              ? colors.error
                              : meta.isTerminal
                                ? colors.success
                                : colors.textPrimary},
                          ]}>
                          {meta.labelKey ? t(meta.labelKey) : meta.status}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>

              {/* Favoris */}
              <View
                style={[
                  styles.glassCard,
                  styles.view17,
                  {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
                ]}>
                <Text
                  style={[styles.text11, {color: colors.textPrimary}]}>
                  {t('home.favorites', {defaultValue: 'Favoris'})}
                </Text>
                {favorites.length === 0 ? (
                  <Text style={[styles.text15, {color: colors.textSecondary}]}>
                    {t('home.favoritesEmpty', {
                      defaultValue: 'Aucun favori pour le moment',
                    })}
                  </Text>
                ) : (
                  favorites.map((f, idx) => (
                    <View
                      key={f.id ?? idx}
                      style={[
                        styles.view24,
                        idx < favorites.length - 1 ? {borderBottomWidth: StyleSheet.hairlineWidth} : styles.view23,
                        {borderBottomColor: colors.borderLight},
                      ]}>
                      <Text
                        style={[styles.text19, {color: colors.textPrimary}]}
                        numberOfLines={1}>
                        {f.title}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1, backgroundColor: 'transparent'},
  hero: {
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 16,
  },
  glassCard: {
    borderWidth: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 9999,
  },
  actions: {
    flexDirection: 'row',
    gap: 9.6,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderWidth: 1,
  },
  btnAction: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  retryBtn: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  view1: {padding: 16, gap: 16},
  view2: {padding: 16, gap: 12},
  view3: {flexDirection: 'row', gap: 10},
  view4: {flex: 1, alignItems: 'center', padding: 12, gap: 8},
  scrollView1: {paddingBottom: 24},
  view5: {margin: 16, padding: 24, alignItems: 'center'},
  text1: {textAlign: 'center'},
  text2: {fontWeight: '600'},
  view6: {paddingHorizontal: 16, paddingTop: 16},
  view7: {paddingVertical: 16, paddingHorizontal: 17.6, shadowOpacity: 0.25, shadowRadius: 12},
  view8: {marginBottom: 14.4, gap: 2},
  text3: {
    fontFamily: 'Fraunces-MediumItalic',
    fontSize: 15.2,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  text4: {fontFamily: 'Fraunces-Bold', fontSize: 24, fontWeight: '700', lineHeight: 28.8},
  view9: {gap: 2},
  text5: {fontSize: 12.48, fontWeight: '600'},
  view10: {flexDirection: 'row', alignItems: 'baseline', gap: 6.4},
  text6: {fontFamily: 'Fraunces-Bold', fontSize: 38.4, fontWeight: '700', lineHeight: 42},
  text7: {
    fontFamily: 'Fraunces-MediumItalic',
    fontSize: 16.8,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  view11: {marginTop: 12.8, gap: 8.8},
  view12: {borderWidth: 1},
  view13: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    width: '100%',
  },
  text8: {fontSize: 13.12},
  text9: {fontSize: 13.12, fontWeight: '700'},
  view14: {marginTop: 'auto'},
  view15: {width: 24, height: 24},
  text10: {fontSize: 12.5, fontWeight: '600', textAlign: 'center', lineHeight: 15},
  view16: {paddingHorizontal: 16, gap: 16, marginTop: 16},
  view17: {padding: 16},
  text11: {fontFamily: 'Fraunces-Bold', fontSize: 16.8, fontWeight: '700', marginBottom: 12},
  text12: {fontSize: 14},
  view18: {flexDirection: 'row', gap: 8, marginTop: 12},
  pressable1: {flex: 1},
  text13: {fontWeight: '600', fontSize: 13.6},
  view19: {gap: 8},
  text14: {fontSize: 13},
  view20: {height: 6, borderRadius: 3, overflow: 'hidden'},
  view21: {height: '100%'},
  pressable2: {alignSelf: 'flex-start', marginTop: 4},
  text15: {fontSize: 13.6},
  view22: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10},
  text16: {flex: 1, fontSize: 13.6},
  text17: {fontSize: 12},
  text18: {fontWeight: '700', fontSize: 13.6},
  view23: {borderBottomWidth: 0},
  view24: {paddingVertical: 8},
  text19: {fontWeight: '600', fontSize: 14},
});
