/**
 * Pièce Retraits (L3c).
 */

import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import type {ComponentRef} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {PageHeader} from '../../../components/PageHeader';
import {useTranslation} from '@shared/i18n';
import {bannerStore} from '@shared/store';
import {
  withdrawalsStore,
  memberProfileStore,
  connectivityStore,
  getDisplayPricing,
} from '@shared/store';
import {memberBalanceStore} from '../../home/store/homeDashboardStore';
import {withdrawalRequestStore} from '../store/withdrawalRequestStore';
import {withdrawalNet} from '@core/utils/dsi';
import {withdrawalStatusMeta} from '@core/utils/withdrawalStatusMeta';
import {
  COUNTRIES,
  countryLabel,
  isKnownCountry,
} from '@core/data/countries';

function fmt(n: number, locale: string) {
  return new Intl.NumberFormat(locale).format(n);
}
function fmtDate(iso: string | null | undefined, locale: string) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(locale);
  } catch {
    return '—';
  }
}

function detectMoyenKind(name: string): 'phone' | 'bank' | 'card' | 'other' {
  const s = name.toLowerCase();
  if (/orange|moov|mtn|wave|mobile|money|airtel/.test(s)) return 'phone';
  if (/banque|bank|virement/.test(s)) return 'bank';
  if (/carte|card|visa/.test(s)) return 'card';
  return 'other';
}

export function MemberWithdrawalsScreen() {
  const {t, i18n} = useTranslation();
  const {colors, radii, glass} = useTheme();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
  const lang = i18n.language?.startsWith('en') ? 'en' : 'fr';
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
  const form = useSyncExternalStore(
    withdrawalRequestStore.subscribe,
    () => withdrawalRequestStore.getState(),
  );
  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
  );

  const [formOpen, setFormOpen] = useState(false);
  const [countryPicker, setCountryPicker] = useState(false);
  const {detailId, detailEvents, detailLoading} = form;
  const pricing = getDisplayPricing();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const formY = useRef(0);

  useEffect(() => {
    memberBalanceStore.load();
    withdrawalsStore.load();
    memberProfileStore.load();
    return () => withdrawalRequestStore.leaveScreen();
  }, []);

  // Messages du Worker : bannière. Seule la saisie incomplète reste sous le formulaire.
  useEffect(() => {
    const m = form.errorMessage;
    if (!m || m === 'withdrawals.errors.required') {
      return;
    }
    bannerStore.notify({
      tone: 'error',
      type: 'withdrawal-error',
      message: m.includes('.') ? t(m) : m,
    });
  }, [form.errorMessage, t]);

  useEffect(() => {
    if (form.uncertain) {
      bannerStore.notify({
        tone: 'warning',
        type: 'withdrawal-uncertain',
        message: t('withdrawals.uncertainResult'),
      });
    }
  }, [form.uncertain, t]);

  useEffect(() => {
    if (form.success) {
      bannerStore.notify({
        tone: 'success',
        type: 'withdrawal-success',
        message: form.success.message || t('withdrawals.successDefault'),
      });
    }
  }, [form.success, t]);

  useEffect(() => {
    if (form.pays) {
      return;
    }
    const pays = profile.data?.pays;
    const target = pays && isKnownCountry(pays) ? pays : 'BF';
    withdrawalRequestStore.setPays(target);
    withdrawalRequestStore.loadMoyens(target);
  }, [profile.data?.pays, form.pays]);

  const solde = bal.data?.soldeDsiActuel ?? 0;
  const totalGagne = bal.data?.totalDsiGagnes ?? 0;
  const liste = wd.data?.retraits ?? [];
  const pending = liste.filter(
    r => !['payee', 'rejetee'].includes((r.statut || '').toLowerCase()),
  ).length;
  const totalDemande = liste.reduce((s, r) => s + (r.montantDsiDemande || 0), 0);
  const dernier = liste[0];
  const montantNum = parseInt(form.montantDsi, 10);
  const estimate =
    Number.isFinite(montantNum) && montantNum > 0
      ? withdrawalNet(montantNum)
      : null;

  const loading = bal.status === 'loading' && !bal.data;

  if (loading) {
    return (
      <View style={[styles.center, styles.view1]} testID="withdrawals-skeleton">
        <ActivityIndicator color={colors.bluePrimary} />
        <Text style={[styles.text1, {color: colors.textSecondary}]}>
          {t('withdrawals.loading')}
        </Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        ref={scrollRef}
        style={styles.scrollView1}
        contentContainerStyle={styles.scrollView2}
        refreshControl={
          <RefreshControl
            refreshing={bal.status === 'loading' || wd.status === 'loading'}
            onRefresh={() => {
              memberBalanceStore.load({force: true});
              withdrawalsStore.load({force: true});
            }}
          />
        }
        testID="screen-withdrawals">
        <PageHeader
          title={t('withdrawals.title')}
          subtitle={t('withdrawals.subtitle')}
          icon="WithdrawalsIcon"
        />

        {/* Hero solde */}
        <View
          style={[styles.view2, {backgroundColor: colors.bgDarkPremium, borderRadius: radii.lg}]}>
          <Text style={[styles.text2, {color: colors.goldPrestige}]}>
            {t('withdrawals.balanceLabel')}
          </Text>
          <Text style={[styles.text3, {color: colors.textOnDark}]}>
            {fmt(solde, locale)}
          </Text>
          <Text style={[styles.text4, {color: colors.textOnDark}]}>
            {t('withdrawals.totalEarned')}{' '}
            <Text style={[styles.text5, {color: colors.textOnDark}]}>{fmt(totalGagne, locale)} DSI</Text>
          </Text>
          <Pressable
            onPress={() => {
              setFormOpen(o => {
                const next = !o;
                if (next) {
                  setTimeout(() => scrollRef.current?.scrollTo({y: formY.current, animated: true}), 50);
                }
                return next;
              });
            }}
            disabled={!online}
            style={[
              styles.btn,
              styles.pressable3,
              online ? styles.pressable1 : styles.pressable2,
              {backgroundColor: colors.goldPrestige},
            ]}
            testID="withdraw-toggle-form">
            <Text style={[styles.text5, {color: colors.bgDarkPremium}]}>
              {formOpen ? t('withdrawals.closeForm') : t('withdrawals.withdrawButton')}
            </Text>
          </Pressable>
        </View>

        {/* Stats */}
        <View style={styles.view3}>
          {[
            {label: t('withdrawals.totalRequested'), value: `${fmt(totalDemande, locale)} DSI`},
            {label: t('withdrawals.pending'), value: String(pending)},
            {
              label: t('withdrawals.lastWithdrawal'),
              value: dernier ? fmtDate(dernier.dateDemande, locale) : t('withdrawals.none'),
            },
            {
              label: t('withdrawals.lastStatus'),
              value: dernier
                ? t(`withdrawals.status.${dernier.statut}`, {
                    defaultValue: dernier.statut || '—',
                  })
                : '—',
              color: dernier
                ? dernier.statut === 'rejetee'
                  ? colors.dangerText
                  : colors.success
                : colors.textPrimary,
            },
          ].map(c => (
            <View
              key={c.label}
              style={[
                styles.view4,
                {borderRadius: radii.md, backgroundColor: glass.bg, borderColor: glass.border},
              ]}>
              <Text style={[styles.text6, {color: colors.textSecondary}]}>{c.label}</Text>
              <Text style={[styles.text7, {color: c.color ?? colors.textPrimary}]}>
                {c.value}
              </Text>
            </View>
          ))}
        </View>

        {/* Formulaire */}
        {formOpen ? (
          <View
            onLayout={e => {
              formY.current = e.nativeEvent.layout.y;
            }}
            style={[
              styles.view5,
              {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
            ]}>
            <Text style={[styles.text8, {color: colors.textMuted}]}>
              {t('withdrawals.infoWindow', {
                start: pricing.withdrawalWindowStartHour,
                end: pricing.withdrawalWindowEndHour,
              })}
            </Text>
            <Text style={[styles.text8, {color: colors.textMuted}]}>
              {t('withdrawals.infoOncePerDay')}
            </Text>
            <Text style={[styles.text8, {color: colors.textMuted}]}>
              {t('withdrawals.infoFees', {
                fixed: pricing.withdrawalFeeFixedFcfa,
                rate: pricing.withdrawalFeeRatePct,
              })}
            </Text>

            {/* Pays */}
            <Text style={[styles.text9, {color: colors.textPrimary}]}>
              {t('withdrawals.countryLabel')}
            </Text>
            <Pressable
              onPress={() => setCountryPicker(true)}
              style={[styles.input, styles.pressable4, {borderColor: colors.borderLight}]}>
              <Text style={{color: colors.textPrimary}}>
                {form.pays
                  ? countryLabel(form.pays, lang as 'fr' | 'en')
                  : t('withdrawals.searchCountry')}
              </Text>
            </Pressable>

            {/* Moyens */}
            <Text style={[styles.text9, {color: colors.textPrimary}]}>
              {t('withdrawals.paymentMethod')}
            </Text>
            {form.moyensLoading ? (
              <ActivityIndicator color={colors.bluePrimary} />
            ) : form.moyens.length === 0 ? (
              <Text style={{color: colors.textSecondary}}>{t('withdrawals.noMethods')}</Text>
            ) : (
              form.moyens.map(m => {
                const selected = form.moyenPaiement === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => withdrawalRequestStore.setMoyen(m)}
                    accessibilityRole="radio"
                    accessibilityState={{checked: selected}}
                    style={[
                      styles.pressable5,
                      {borderRadius: radii.md, borderColor: selected ? colors.goldPrestige : colors.borderLight, backgroundColor: selected ? colors.goldLight : colors.bgSurface},
                    ]}>
                    <Text style={[selected ? styles.text5 : styles.text10, {color: colors.textPrimary}]}>
                      {m}
                    </Text>
                  </Pressable>
                );
              })
            )}

            {/* Montant */}
            <Text style={styles.text9}>{t('withdrawals.amountLabel')}</Text>
            <TextInput
              value={form.montantDsi}
              onChangeText={v => withdrawalRequestStore.setMontant(v)}
              keyboardType="number-pad"
              placeholder={t('withdrawals.amountPlaceholder')}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, {borderColor: colors.borderLight, color: colors.textPrimary}]}
              testID="withdraw-amount"
            />
            {estimate ? (
              <View style={styles.view6}>
                <Text style={[styles.text11, {color: colors.textSecondary}]}>
                  {t('withdrawals.estimateBrut', {
                    defaultValue: 'Brut (estimation)',
                  })}
                  : {fmt(estimate.brut, locale)} FCFA
                </Text>
                <Text style={[styles.text11, {color: colors.textSecondary}]}>
                  {t('withdrawals.estimateFees', {defaultValue: 'Frais (estimation)'})}
                  : {fmt(estimate.frais, locale)} FCFA
                </Text>
                <Text style={[styles.text12, {color: colors.homeGold}]}>
                  {t('withdrawals.estimateNet', {defaultValue: 'Net reçu (estimation)'})}
                  : {fmt(estimate.net, locale)} FCFA
                </Text>
                {estimate.net <= 0 ? (
                  <Text style={[styles.text11, {color: colors.error}]} accessibilityRole="alert">
                    {t('withdrawals.amountTooLow')}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {/* Numéro */}
            <Text style={styles.text9}>{t('withdrawals.field.numero')}</Text>
            <TextInput
              value={form.numeroPaiement}
              onChangeText={v => withdrawalRequestStore.setNumero(v)}
              keyboardType={
                form.moyenPaiement && detectMoyenKind(form.moyenPaiement) === 'phone'
                  ? 'phone-pad'
                  : 'default'
              }
              style={[styles.input, {borderColor: colors.borderLight, color: colors.textPrimary}]}
              testID="withdraw-numero"
            />

            {form.errorMessage === 'withdrawals.errors.required' ? (
              <Text style={{color: colors.error}} accessibilityRole="alert">
                {t('withdrawals.errors.required')}
              </Text>
            ) : null}
            {form.success ? (
              <View
                style={[styles.view7, {backgroundColor: colors.successBg, borderRadius: radii.md}]}
                accessibilityRole="summary">
                <Text style={[styles.text11, {color: colors.textPrimary}]}>
                  {fmt(form.success.montantDsiDemande, locale)} DSI →{' '}
                  {fmt(form.success.montantFcfaDemande, locale)} FCFA brut, frais{' '}
                  {fmt(form.success.fraisRetraitFcfa, locale)}, net{' '}
                  {fmt(form.success.montantFcfa, locale)} FCFA
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => { withdrawalRequestStore.submit(); }}
              disabled={form.submitting || !online}
              style={[
                styles.btn,
                form.submitting || !online ? styles.pressable2 : styles.pressable1,
                {backgroundColor: colors.bgDarkPremium},
              ]}
              testID="withdraw-submit">
              <Text style={[styles.text5, {color: colors.goldPrestige}]}>
                {form.submitting
                  ? t('withdrawals.submitting')
                  : t('withdrawals.submit')}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Historique */}
        <View
          style={[
            styles.view8,
            {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
          ]}>
          <Text style={[styles.text13, {color: colors.textPrimary}]}>
            {t('withdrawals.historyTitle')}
          </Text>
          {liste.length === 0 ? (
            <Text style={{color: colors.textSecondary}}>{t('withdrawals.emptyHistory')}</Text>
          ) : (
            liste.map(item => {
              const meta = withdrawalStatusMeta(item.statut);
              return (
                <Pressable
                  key={item.idRetrait}
                  onPress={() => { withdrawalRequestStore.openDetail(item.idRetrait); }}
                  style={[styles.pressable6, {borderRadius: radii.md, borderColor: colors.borderLight}]}>
                  <View style={styles.view9}>
                    <Text style={[styles.text5, {color: colors.textPrimary}]}>
                      {fmt(item.montantDsiDemande, locale)} DSI
                    </Text>
                    <Text
                      style={[
                        styles.text14,
                        {color: meta.isRejected
                          ? colors.error
                          : meta.isTerminal
                            ? colors.success
                            : colors.warning},
                      ]}>
                      {meta.labelKey
                        ? t(meta.labelKey)
                        : meta.status}
                    </Text>
                  </View>
                  <Text style={[styles.text11, {color: colors.textSecondary}]}>
                    {fmt(item.montantFcfa, locale)} FCFA · {fmtDate(item.dateDemande, locale)}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Country picker */}
      <Modal visible={countryPicker} animationType="slide" transparent>
        <View style={[styles.view10, {backgroundColor: colors.overlay}]}>
          <View
            style={[styles.view11, {backgroundColor: colors.bgSurface}]}>
            <Text style={styles.text15}>
              {t('withdrawals.countryLabel')}
            </Text>
            <FlatList
              data={[...COUNTRIES]}
              keyExtractor={c => c.code}
              renderItem={({item}) => (
                <Pressable
                  onPress={() => {
                    withdrawalRequestStore.setPays(item.code);
                    withdrawalRequestStore.loadMoyens(item.code);
                    setCountryPicker(false);
                  }}
                  style={[
                    styles.pressable7,
                    {borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderLight},
                  ]}>
                  <Text style={{color: colors.textPrimary}}>
                    {lang === 'en' ? item.nameEn : item.nameFr}
                  </Text>
                </Pressable>
              )}
            />
            <Pressable onPress={() => setCountryPicker(false)} style={styles.pressable8}>
              <Text style={[styles.text16, {color: colors.bluePrimary}]}>
                {t('common.close')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Detail sheet */}
      <Modal visible={!!detailId} animationType="slide" transparent>
        <View style={[styles.view10, {backgroundColor: colors.overlay}]}>
          <View
            style={[styles.view12, {backgroundColor: colors.bgSurface}]}>
            <Text style={styles.text17}>
              {t('withdrawals.details')}
            </Text>
            {detailLoading ? (
              <ActivityIndicator color={colors.bluePrimary} />
            ) : (
              <>
                {(() => {
                  const item = liste.find(x => x.idRetrait === detailId);
                  const meta = withdrawalStatusMeta(item?.statut);
                  if (meta.isRejected) {
                    return (
                      <Text style={{color: colors.error}}>
                        {t('withdrawals.rejectedMessage', {
                          defaultValue: 'Cette demande a été rejetée. Les DSI ont été restitués.',
                        })}
                      </Text>
                    );
                  }
                  if (meta.showFrieze) {
                    return (
                      <View style={styles.view13}>
                        {['demande', 'validee', 'envoyee', 'payee'].map((s, i) => {
                          const done = meta.friezeIndex >= i;
                          return (
                            <View key={s} style={styles.view14}>
                              <View
                                style={[
                                  styles.view15,
                                  {backgroundColor: done
                                    ? colors.goldPrestige
                                    : colors.bgSurfaceAlt},
                                ]}
                              />
                              <Text style={[styles.text18, {color: colors.textSecondary}]}>
                                {t(`withdrawals.status.${s}`)}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    );
                  }
                  return (
                    <Text style={{color: colors.textSecondary}}>{meta.status}</Text>
                  );
                })()}
                <Text style={styles.text9}>{t('withdrawals.colStatus')}</Text>
                {detailEvents.length === 0 ? (
                  <Text style={{color: colors.textMuted}}>—</Text>
                ) : (
                  detailEvents.map((ev, idx) => (
                    <Text key={idx} style={[styles.text11, {color: colors.textSecondary}]}>
                      {fmtDate(ev.date, locale)} · {ev.champ || '—'} :{' '}
                      {ev.ancienneValeur ?? '—'} → {ev.nouvelleValeur ?? '—'}
                    </Text>
                  ))
                )}
              </>
            )}
            <Pressable
              onPress={() => withdrawalRequestStore.closeDetail()}
              style={[styles.btn, {backgroundColor: colors.bgDarkPremium}]}>
              <Text style={[styles.text5, {color: colors.goldPrestige}]}>
                {t('common.close')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  view1: {padding: 24},
  text1: {marginTop: 12},
  scrollView1: {flex: 1, backgroundColor: 'transparent'},
  scrollView2: {padding: 16, paddingBottom: 40, gap: 16},
  view2: {padding: 20, gap: 8},
  text2: {fontSize: 12, fontWeight: '700'},
  text3: {fontFamily: 'Fraunces-Bold', fontSize: 36},
  text4: {opacity: 0.85},
  text5: {fontWeight: '700'},
  pressable1: {opacity: 1},
  pressable2: {opacity: 0.5},
  pressable3: {marginTop: 8},
  view3: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  view4: {width: '48%', flexGrow: 1, padding: 12, borderWidth: 1},
  text6: {fontSize: 11},
  text7: {marginTop: 4, fontWeight: '700'},
  view5: {borderWidth: 1, padding: 16, gap: 12},
  text8: {fontSize: 12},
  text9: {fontWeight: '600'},
  pressable4: {justifyContent: 'center'},
  pressable5: {flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderWidth: 1},
  text10: {fontWeight: '500'},
  view6: {gap: 4},
  text11: {fontSize: 13},
  text12: {fontSize: 14, fontWeight: '700'},
  view7: {padding: 12},
  view8: {borderWidth: 1, padding: 16, gap: 10},
  text13: {fontFamily: 'Fraunces-Bold', fontSize: 16},
  pressable6: {padding: 12, borderWidth: 1, gap: 4},
  view9: {flexDirection: 'row', justifyContent: 'space-between'},
  text14: {fontWeight: '600', fontSize: 12},
  view10: {flex: 1, justifyContent: 'flex-end'},
  view11: {borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '70%', padding: 16},
  text15: {fontWeight: '700', marginBottom: 12},
  pressable7: {paddingVertical: 14},
  pressable8: {padding: 12},
  text16: {textAlign: 'center'},
  view12: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
    padding: 20,
    gap: 12,
  },
  text17: {fontFamily: 'Fraunces-Bold', fontSize: 18},
  view13: {flexDirection: 'row', gap: 6},
  view14: {flex: 1, alignItems: 'center', gap: 4},
  view15: {height: 6, width: '100%', borderRadius: 3},
  text18: {fontSize: 10},
});
