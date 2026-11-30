/**
 * Pièce Avoirs DSI (L3c).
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
import {useNavigation} from '@react-navigation/native';
import {Text, useTheme, Icon} from '@shared/designsystem';
import {PageHeader} from '../../../components/PageHeader';
import {useTranslation} from '@shared/i18n';
import {withdrawalsStore} from '@shared/store';
import {memberBalanceStore} from '../../home/store/homeDashboardStore';
import {GiftCodeOverlay} from '../components/GiftCodeOverlay';
import {withdrawalStatusMeta} from '@core/utils/withdrawalStatusMeta';
import {connectivityStore} from '@shared/store';

function fmt(n: number, locale: string) {
  return new Intl.NumberFormat(locale).format(n);
}
function fmtDate(iso: string | null | undefined, locale: string) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function MemberDsiHoldingsScreen() {
  const {t, i18n} = useTranslation();
  const {colors, radii, glass} = useTheme();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
  const navigation = useNavigation<any>();
  const online = useSyncExternalStore(
    connectivityStore.subscribe,
    () => connectivityStore.isOnline(),
    () => true,
  );

  const bal = useSyncExternalStore(
    cb => memberBalanceStore.subscribe(() => cb()),
    () => memberBalanceStore.getState(),
  );
  const wd = useSyncExternalStore(
    cb => withdrawalsStore.subscribe(() => cb()),
    () => withdrawalsStore.getState(),
  );

  const [useOpen, setUseOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [loadedAt, setLoadedAt] = useState<string | null>(null);

  useEffect(() => {
    memberBalanceStore.load().then(() => {
      setLoadedAt(new Date().toISOString());
    });
    withdrawalsStore.load();
  }, []);

  useEffect(() => {
    if (bal.status === 'success' && bal.data) {
      setLoadedAt(new Date().toISOString());
    }
  }, [bal.status, bal.data]);

  const solde = bal.data?.soldeDsiActuel ?? 0;
  const total = bal.data?.totalDsiGagnes ?? 0;
  const recent = (wd.data?.retraits ?? []).slice(0, 3);
  const loading = bal.status === 'loading' && !bal.data;

  if (loading) {
    return (
      <View style={[styles.center, styles.view1]} testID="dsi-skeleton">
        <ActivityIndicator color={colors.bluePrimary} />
        <Text style={[styles.text1, {color: colors.textSecondary}]}>
          {t('dsi.loading')}
        </Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.scrollView1}
        contentContainerStyle={styles.scrollView2}
        refreshControl={
          <RefreshControl
            refreshing={bal.status === 'loading'}
            onRefresh={() => {
              memberBalanceStore.load({force: true});
              withdrawalsStore.load({force: true});
            }}
          />
        }
        testID="screen-dsi">
        <PageHeader
          title={t('dsi.title')}
          subtitle={t('dsi.subtitle')}
          icon="DsiIcon"
        />

        {/* Héros */}
        <View
          style={[styles.view2, {backgroundColor: colors.bgDarkPremium, borderRadius: radii.lg}]}>
          <Text style={[styles.text2, {color: colors.goldPrestige}]}>
            {t('dsi.balanceLabel')}
          </Text>
          <Text style={[styles.text3, {color: colors.textOnDark}]}>
            {fmt(solde, locale)}
          </Text>
          <Text style={[styles.text4, {color: colors.textOnDark}]}>
            {t('dsi.balanceDescription')}
          </Text>
          <Pressable
            onPress={() => setUseOpen(o => !o)}
            style={[styles.btn, {backgroundColor: colors.goldPrestige}]}>
            <Text style={[styles.text5, {color: colors.bgDarkPremium}]}>
              {t('dsi.useButton')}
            </Text>
          </Pressable>
          {useOpen ? (
            <View style={styles.view3}>
              <Pressable
                onPress={() => navigation.navigate('MemberSubscription')}
                style={[styles.choice, {borderColor: colors.goldBorder}]}>
                <Icon name="SubscriptionIcon" size={20} color={colors.goldPrestige} />
                <Text style={[styles.text6, {color: colors.textOnDark}]}>
                  {t('dsi.use.subscription', {defaultValue: t('rooms.subscription')})}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => navigation.getParent()?.navigate('Shop')}
                style={[styles.choice, {borderColor: colors.goldBorder}]}>
                <Icon name="BagIcon" size={20} color={colors.goldPrestige} />
                <Text style={[styles.text6, {color: colors.textOnDark}]}>
                  {t('dsi.use.shop', {defaultValue: 'Boutique'})}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => navigation.getParent()?.navigate('Marketplace')}
                style={[styles.choice, {borderColor: colors.goldBorder}]}>
                <Icon name="StoreIcon" size={20} color={colors.goldPrestige} />
                <Text style={[styles.text6, {color: colors.textOnDark}]}>
                  {t('dsi.use.marketplace', {defaultValue: 'Marketplace'})}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Bandeau cadeau */}
        <View
          style={[
            styles.view4,
            {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
          ]}>
          <View style={styles.view5}>
            <Icon name="GiftIcon" size={28} color={colors.goldPrestige} />
            <View style={styles.view6}>
              <Text style={[styles.text5, {color: colors.textPrimary}]}>
                {t('dsi.giftBannerTitle')}
              </Text>
              <Text style={[styles.text7, {color: colors.textSecondary}]}>
                {t('dsi.giftBannerText')}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => setGiftOpen(true)}
            disabled={!online}
            style={[
              styles.btn,
              online ? styles.pressable1 : styles.pressable2,
              {backgroundColor: colors.bgDarkPremium},
            ]}>
            <Text style={[styles.text5, {color: colors.goldPrestige}]}>
              {t('dsi.giftOpen')}
            </Text>
          </Pressable>
        </View>

        {/* Stats */}
        <View style={styles.view7}>
          <View
            style={[
              styles.view8,
              {borderRadius: radii.md, backgroundColor: glass.bg, borderColor: colors.goldBorder},
            ]}>
            <Text style={[styles.text8, {color: colors.textSecondary}]}>
              {t('dsi.statEarned')}
            </Text>
            <Text style={[styles.text9, {color: colors.homeGold}]}>
              {fmt(total, locale)}
            </Text>
            <Text style={[styles.text8, {color: colors.textMuted}]}>
              {t('dsi.statEarnedNote')}
            </Text>
          </View>
          <View
            style={[
              styles.view8,
              {borderRadius: radii.md, backgroundColor: glass.bg, borderColor: glass.border},
            ]}>
            <Text style={[styles.text8, {color: colors.textSecondary}]}>
              {t('dsi.statUpdated')}
            </Text>
            <Text style={[styles.text10, {color: colors.textPrimary}]}>
              {fmtDate(loadedAt, locale)}
            </Text>
            <Text style={[styles.text8, {color: colors.textMuted}]}>
              {t('dsi.statUpdatedNote')}
            </Text>
          </View>
        </View>

        {/* Retraits récents */}
        <View
          style={[
            styles.view4,
            {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
          ]}>
          <View style={styles.view9}>
            <Text style={[styles.text11, {color: colors.textPrimary}]}>
              {t('dsi.recentWithdrawals')}
            </Text>
            <Pressable onPress={() => navigation.navigate('MemberWithdrawals')}>
              <Text style={[styles.text12, {color: colors.bluePrimary}]}>
                {t('dsi.viewAllWithdrawals')}
              </Text>
            </Pressable>
          </View>
          {recent.length === 0 ? (
            <Text style={{color: colors.textSecondary}}>{t('dsi.emptyWithdrawals')}</Text>
          ) : (
            recent.map(item => {
              const meta = withdrawalStatusMeta(item.statut);
              return (
                <View
                  key={item.idRetrait}
                  style={[
                    styles.view10,
                    {borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderLight},
                  ]}>
                  <View>
                    <Text style={[styles.text6, {color: colors.textPrimary}]}>
                      {fmt(item.montantDsiDemande, locale)} DSI
                    </Text>
                    <Text style={[styles.text13, {color: colors.textSecondary}]}>
                      {fmtDate(item.dateDemande, locale)}
                    </Text>
                  </View>
                  <Text style={[styles.text13, {color: colors.textSecondary}]}>
                    {meta.labelKey ? t(meta.labelKey) : meta.status}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Historique DSI non branché (route non capturée) */}
        <View
          style={[
            styles.view11,
            {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
          ]}>
          <Text style={[styles.text11, {color: colors.textPrimary}]}>
            {t('dsi.historyTitle')}
          </Text>
          <Text style={[styles.text7, {color: colors.textSecondary}]}>
            {t('dsi.historySubtitle')}
          </Text>
          <Text style={[styles.text7, {color: colors.textMuted}]}>{t('dsi.historySoon')}</Text>
        </View>
      </ScrollView>

      <GiftCodeOverlay visible={giftOpen} onClose={() => setGiftOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  btn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  view1: {padding: 24},
  text1: {marginTop: 12},
  scrollView1: {flex: 1, backgroundColor: 'transparent'},
  scrollView2: {padding: 16, paddingBottom: 32, gap: 16},
  view2: {padding: 20, gap: 10},
  text2: {fontWeight: '700', fontSize: 12},
  text3: {fontFamily: 'Fraunces-Bold', fontSize: 36},
  text4: {opacity: 0.8, fontSize: 13},
  text5: {fontWeight: '700'},
  view3: {gap: 8},
  text6: {fontWeight: '600'},
  view4: {borderWidth: 1, padding: 16, gap: 10},
  view5: {flexDirection: 'row', alignItems: 'center', gap: 10},
  view6: {flex: 1},
  text7: {fontSize: 13},
  pressable1: {opacity: 1},
  pressable2: {opacity: 0.5},
  view7: {flexDirection: 'row', gap: 8},
  view8: {flex: 1, padding: 14, borderWidth: 1},
  text8: {fontSize: 11},
  text9: {fontFamily: 'Fraunces-Bold', fontSize: 20},
  text10: {fontWeight: '700', fontSize: 14},
  view9: {flexDirection: 'row', justifyContent: 'space-between'},
  text11: {fontFamily: 'Fraunces-Bold', fontSize: 16},
  text12: {fontWeight: '600', fontSize: 13},
  view10: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8},
  text13: {fontSize: 12},
  view11: {borderWidth: 1, padding: 16, gap: 6},
});
