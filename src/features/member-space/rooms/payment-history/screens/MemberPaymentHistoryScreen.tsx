/**
 * Pièce Paiements — historique paginé (L3b).
 */

import React, {useEffect, useSyncExternalStore} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {PageHeader} from '../../../components/PageHeader';
import {useTranslation} from '@shared/i18n';
import {formatMontant} from '@core/utils/formatMontant';
import {paymentsHistoryStore} from '../store/paymentsHistoryStore';

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(locale);
  } catch {
    return '—';
  }
}

export function MemberPaymentHistoryScreen() {
  const {t, i18n} = useTranslation();
  const {colors, radii, glass} = useTheme();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';

  const st = useSyncExternalStore(
    paymentsHistoryStore.subscribe,
    () => paymentsHistoryStore.getState(),
    () => paymentsHistoryStore.getState(),
  );

  useEffect(() => {
    paymentsHistoryStore.load(1);
  }, []);

  const loading = st.status === 'loading' && st.items.length === 0;
  const paidOnPage = st.items.filter(i => i.statut === 'paid').length;
  const pendingOnPage = st.items.filter(i => i.statut === 'pending').length;

  if (loading) {
    return (
      <View style={[styles.center, styles.view1]} testID="payments-skeleton">
        <ActivityIndicator color={colors.bluePrimary} />
        <Text style={[styles.text1, {color: colors.textSecondary}]}>
          {t('payments.loading')}
        </Text>
      </View>
    );
  }

  if (st.status === 'error' && st.items.length === 0) {
    return (
      <View style={[styles.center, styles.view1]} testID="payments-error">
        <Text style={[styles.text2, {color: colors.textSecondary}]}>
          {st.error?.includes('.') ? t(st.error) : st.error}
        </Text>
        <Pressable
          onPress={() => { paymentsHistoryStore.load(1, {force: true}); }}
          style={[styles.btn, styles.pressable1, {backgroundColor: colors.bgDarkPremium}]}>
          <Text style={[styles.text3, {color: colors.goldPrestige}]}>
            {t('common.retry')}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scrollView1}
      contentContainerStyle={styles.scrollView2}
      refreshControl={
        <RefreshControl
          refreshing={st.pageLoading || (st.status === 'loading' && st.items.length > 0)}
          onRefresh={() => {
            paymentsHistoryStore.invalidate();
            paymentsHistoryStore.load(st.page, {force: true});
          }}
        />
      }
      testID="screen-payments">
      <PageHeader
        title={t('payments.title')}
        subtitle={t('payments.subtitle')}
        icon="PaymentsIcon"
      />

      {/* Héros */}
      <View
        style={[styles.view2, {backgroundColor: colors.bgDarkPremium, borderRadius: radii.lg}]}>
        <Text
          style={[
            styles.text4,
            {color: colors.goldPrestige, backgroundColor: colors.goldHalo14, borderRadius: radii.sm},
          ]}>
          {t('payments.heroLabel')}
        </Text>
        <Text
          style={[styles.text5, {color: colors.textOnDark}]}>
          {st.total}
        </Text>
        <Text style={[styles.text6, {color: colors.textOnDark}]}>
          {st.total <= 1
            ? t('payments.heroCaption')
            : t('payments.heroCaptionPlural')}
        </Text>
      </View>

      {/* 3 stats page */}
      <View style={styles.view3}>
        {[
          {label: t('payments.statPaid'), value: String(paidOnPage), gold: false},
          {
            label: t('payments.statPending'),
            value: String(pendingOnPage),
            gold: true,
          },
          {
            label: t('payments.statPage'),
            value: `${st.page} / ${Math.max(st.totalPages, 1)}`,
            gold: false,
          },
        ].map(c => (
          <View
            key={c.label}
            style={[
              styles.view4,
              {borderRadius: radii.md, backgroundColor: glass.bg, borderColor: c.gold ? colors.goldBorder : glass.border},
            ]}>
            <Text style={[styles.text7, {color: colors.textSecondary}]}>{c.label}</Text>
            <Text
              style={[styles.text8, {color: c.gold ? colors.homeGold : colors.textPrimary}]}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Liste */}
      <View
        style={[
          styles.view7,
          st.pageLoading ? styles.view5 : styles.view6,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}>
        {st.items.length === 0 ? (
          <Text style={{color: colors.textSecondary}}>{t('payments.empty')}</Text>
        ) : (
          st.items.map((item, idx) => {
            const stKey = item.statut;
            const isPaid = stKey === 'paid';
            const isPending = stKey === 'pending';
            const pillBg = isPaid
              ? colors.successBg
              : isPending
                ? colors.warningBg
                : colors.bgSurfaceAlt;
            const pillFg = isPaid
              ? colors.success
              : isPending
                ? colors.warning
                : colors.textSecondary;
            const label = isPaid
              ? t('payments.statusPaid')
              : isPending
                ? t('payments.statusPending')
                : stKey || t('payments.statusUnknown');
            return (
              <View
                key={item.idTransaction ?? `${idx}`}
                style={[
                  styles.view8,
                  {borderRadius: radii.md, borderColor: colors.borderLight, backgroundColor: colors.bgSurface},
                ]}
                accessibilityRole="summary">
                <View
                  style={styles.view9}>
                  <Text style={[styles.text9, {color: colors.textSecondary}]}>
                    {formatDate(
                      item.dateConfirmation || item.dateCreation,
                      locale,
                    )}
                  </Text>
                  <View
                    style={[styles.view10, {backgroundColor: pillBg}]}>
                    <View
                      style={[styles.view11, {backgroundColor: pillFg}]}
                    />
                    <Text style={[styles.text10, {color: pillFg}]}>
                      {label}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[styles.text11, {color: colors.textPrimary}]}>
                  {formatMontant(item.montant, item.devise, locale)}
                </Text>
                <Text style={[styles.text9, {color: colors.textSecondary}]}>
                  {[item.typePaiement, item.plateforme]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </Text>
                <Text style={[styles.text12, {color: colors.textMuted}]}>
                  {t('payments.colRef')}: {item.referenceExterne || item.idTransaction || '—'}
                </Text>
              </View>
            );
          })
        )}
      </View>

      {/* Pager */}
      {st.totalPages > 1 ? (
        <View
          style={styles.view12}>
          <Pressable
            onPress={() => paymentsHistoryStore.prevPage()}
            disabled={st.page <= 1 || st.pageLoading}
            style={[
              styles.btn,
              st.page <= 1 || st.pageLoading ? styles.pressable2 : styles.pressable3,
              {backgroundColor: colors.bgSurfaceAlt},
            ]}>
            <Text style={[styles.text3, {color: colors.textPrimary}]}>
              {t('payments.prev')}
            </Text>
          </Pressable>
          <Text style={[styles.text9, {color: colors.textSecondary}]}>
            {st.totalPages <= 1
              ? t('payments.pageInfo', {page: st.page, total: st.totalPages})
              : t('payments.pageInfoPlural', {
                  page: st.page,
                  total: st.totalPages,
                })}
          </Text>
          <Pressable
            onPress={() => paymentsHistoryStore.nextPage()}
            disabled={st.page >= st.totalPages || st.pageLoading}
            style={[
              styles.btn,
              st.page >= st.totalPages || st.pageLoading ? styles.pressable2 : styles.pressable3,
              {backgroundColor: colors.bgSurfaceAlt},
            ]}>
            <Text style={[styles.text3, {color: colors.textPrimary}]}>
              {t('payments.next')}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  view1: {padding: 24},
  text1: {marginTop: 12},
  text2: {textAlign: 'center'},
  pressable1: {marginTop: 16},
  text3: {fontWeight: '600'},
  scrollView1: {flex: 1, backgroundColor: 'transparent'},
  scrollView2: {padding: 16, paddingBottom: 32, gap: 16},
  view2: {padding: 20, gap: 8},
  text4: {
    fontSize: 12,
    fontWeight: '700',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  text5: {fontFamily: 'Fraunces-Bold', fontSize: 38, lineHeight: 42},
  text6: {fontSize: 14, opacity: 0.85},
  view3: {flexDirection: 'row', gap: 8},
  view4: {flex: 1, minHeight: 80, padding: 12, justifyContent: 'space-between', borderWidth: 1},
  text7: {fontSize: 11},
  text8: {marginTop: 6, fontWeight: '700', fontSize: 18},
  view5: {opacity: 0.55},
  view6: {opacity: 1},
  view7: {borderWidth: 1, padding: 16, gap: 12},
  view8: {padding: 14, borderWidth: 1, gap: 6},
  view9: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  text9: {fontSize: 13},
  view10: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  view11: {width: 6, height: 6, borderRadius: 3},
  text10: {fontWeight: '700', fontSize: 12},
  text11: {fontFamily: 'Fraunces-Bold', fontSize: 20},
  text12: {fontSize: 12},
  view12: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  pressable2: {opacity: 0.4},
  pressable3: {opacity: 1},
});
