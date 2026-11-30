/**
 * Pièce Abonnement — consultation + renouvellement DSI / FCFA (L3a).
 * Écran → store uniquement (R-LAY).
 */

import React, {useCallback, useEffect, useSyncExternalStore} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {PageHeader} from '../../../components/PageHeader';
import {useTranslation} from '@shared/i18n';
import {
  bannerStore,
  memberSubscriptionStore,
  connectivityStore,
  getDisplayPricing,
} from '@shared/store';
import {computeSubscription} from '@core/utils/subscription';
import {planLabel, statusLabel} from '@core/utils/displayLabels';
import {validerChampPaiement} from '@core/utils/paymentFieldValidation';
import {subscriptionRenewalStore} from '../store/subscriptionRenewalStore';

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) {
    return '—';
  }
  try {
    return new Date(iso).toLocaleDateString(locale);
  } catch {
    return '—';
  }
}

function modeLabel(
  mode: string | null | undefined,
  t: (k: string) => string,
): string {
  if (!mode) {
    return '—';
  }
  const m = mode.toLowerCase();
  if (m === 'dsi') {
    return 'DSI';
  }
  if (m === 'fcfa') {
    return 'FCFA';
  }
  if (m === 'fondateur' || m === 'founder') {
    return t('subscription.modeFounder');
  }
  return mode;
}

export function MemberSubscriptionScreen() {
  const {t, i18n} = useTranslation();
  const {colors, radii, glass} = useTheme();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
  const amountDsi = new Intl.NumberFormat(locale).format(getDisplayPricing().renewalPriceDsi);

  const subState = useSyncExternalStore(
    cb => memberSubscriptionStore.subscribe(() => cb()),
    () => memberSubscriptionStore.getState(),
    () => memberSubscriptionStore.getState(),
  );
  const renewal = useSyncExternalStore(
    subscriptionRenewalStore.subscribe,
    () => subscriptionRenewalStore.getState(),
    () => subscriptionRenewalStore.getState(),
  );
  const online = useSyncExternalStore(
    connectivityStore.subscribe,
    () => connectivityStore.isOnline(),
    () => true,
  );

  useEffect(() => {
    memberSubscriptionStore.load();
    return () => {
      subscriptionRenewalStore.leaveScreen();
    };
  }, []);

  const onRefresh = useCallback(() => {
    memberSubscriptionStore.load();
  }, []);

  const loading = subState.status === 'loading' && !subState.data;
  const error = subState.status === 'error' ? subState.error : null;
  const abonnement = subState.data;
  const computed = computeSubscription(abonnement);
  const etat = computed.state; // active | expired | none

  // Résultat du renouvellement (message du Worker ou clé i18n) : bannière.
  useEffect(() => {
    const m = renewal.message;
    if (!m || (renewal.phase !== 'success' && renewal.phase !== 'error')) {
      return;
    }
    bannerStore.notify({
      tone: renewal.phase === 'success' ? 'success' : 'error',
      type: 'renewal-result',
      message: m.includes('.') ? t(m) : m,
    });
  }, [renewal.phase, renewal.message, t]);

  if (loading) {
    return (
      <View style={[styles.center, styles.view1]} testID="subscription-skeleton">
        <ActivityIndicator color={colors.bluePrimary} />
        <Text style={[styles.text1, {color: colors.textSecondary}]}>
          {t('subscription.loading')}
        </Text>
      </View>
    );
  }

  if (error && !abonnement) {
    return (
      <View style={[styles.center, styles.view1]} testID="subscription-error">
        <Text style={[styles.text2, {color: colors.textSecondary}]}>
          {String(error)}
        </Text>
        <Pressable
          onPress={() => { memberSubscriptionStore.load(); }}
          style={[styles.btn, styles.pressable1, {backgroundColor: colors.bgDarkPremium}]}>
          <Text style={[styles.text3, {color: colors.goldPrestige}]}>
            {t('common.retry')}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!abonnement?.formule) {
    return (
      <View style={[styles.center, styles.view1]} testID="subscription-empty">
        <Text style={{color: colors.textSecondary}}>{t('subscription.empty')}</Text>
      </View>
    );
  }

  const pillBg =
    etat === 'active'
      ? colors.successBg
      : etat === 'expired'
        ? colors.warningBg
        : colors.bgSurfaceAlt;
  const pillFg =
    etat === 'active'
      ? colors.success
      : etat === 'expired'
        ? colors.warning
        : colors.textSecondary;

  const renewDisabled =
    !online || renewal.paymentInProgress || renewal.submitting;

  return (
    <ScrollView
      style={styles.scrollView1}
      contentContainerStyle={styles.scrollView2}
      refreshControl={
        <RefreshControl refreshing={subState.status === 'loading'} onRefresh={onRefresh} />
      }
      testID="screen-subscription">
      <PageHeader
        title={t('subscription.title')}
        subtitle={t('subscription.subtitle')}
        icon="SubscriptionIcon"
      />

      {/* Héros */}
      <View
        style={[
          styles.card,
          styles.view2,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}>
        <Text style={[styles.text4, {color: colors.textMuted}]}>
          {t('subscription.currentAccess')}
        </Text>
        <View style={styles.view3}>
          <Text
            style={[styles.text5, {color: colors.textPrimary}]}>
            {planLabel(t, abonnement.formule)}
          </Text>
          {abonnement.statut ? (
            <View style={[styles.pill, {backgroundColor: pillBg}]}>
              <Text style={[styles.text6, {color: pillFg}]}>
                {statusLabel(t, abonnement.statut)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* 3 chiffres */}
      <View style={styles.view4}>
        {[
          {
            label: t('subscription.startDate'),
            value: formatDate(abonnement.dateDebut, locale),
            gold: false,
          },
          {
            label: t('subscription.endDate'),
            value: formatDate(abonnement.dateFin, locale),
            gold: true,
          },
          {
            label: t('subscription.paymentMode'),
            value: modeLabel(abonnement.modePaiement, t),
            gold: false,
          },
        ].map(c => (
          <View
            key={c.label}
            style={[
              styles.card,
              styles.view5,
              {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.md},
            ]}>
            <Text numberOfLines={2} style={[styles.text7, {color: colors.textSecondary}]}>{c.label}</Text>
            <Text
              style={[styles.text8, {color: c.gold ? colors.homeGold : colors.textPrimary}]}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Action renouveler */}
      <View
        style={[
          styles.card,
          styles.view6,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}>
        {renewal.paymentInProgress ? (
          <Text style={[styles.text3, {color: colors.warning}]}>
            {t('subscription.paymentInProgress', {
              defaultValue: 'Paiement en cours…',
            })}
          </Text>
        ) : null}

        {renewal.phase === 'idle' || renewal.phase === 'success' || renewal.phase === 'error' ? (
          <Pressable
            onPress={() => subscriptionRenewalStore.openPanel()}
            disabled={renewDisabled}
            style={[
              styles.btn,
              renewDisabled ? styles.pressable2 : styles.pressable3,
              {backgroundColor: colors.bgDarkPremium},
            ]}
            accessibilityRole="button"
            testID="renew-open">
            <Text style={[styles.text9, {color: colors.goldPrestige}]}>
              {t('subscription.renewButton')}
            </Text>
          </Pressable>
        ) : null}

        {!online ? (
          <Text style={[styles.text10, {color: colors.warning}]}>
            {t('app.connectivity.offlineMessage')}
          </Text>
        ) : null}

        {/* Panneau choix mode */}
        {renewal.phase === 'choose_mode' ? (
          <View style={styles.view7}>
            <Text style={[styles.text3, {color: colors.textPrimary}]}>
              {t('subscription.chooseMode')}
            </Text>
            <Pressable
              onPress={() => { subscriptionRenewalStore.chooseFcfa(); }}
              style={[styles.btn, {backgroundColor: colors.blueLight}]}
              testID="renew-fcfa">
              <Text style={[styles.text3, {color: colors.bluePrimary}]}>
                {t('subscription.payFcfa')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => subscriptionRenewalStore.chooseDsi()}
              style={[styles.btn, {backgroundColor: colors.goldLight}]}
              testID="renew-dsi">
              <Text style={[styles.text3, {color: colors.badgeActiveText}]}>
                {t('subscription.payDsi')}
              </Text>
            </Pressable>
            <Text style={[styles.text11, {color: colors.textMuted}]}>
              {t('subscription.actionNote')}
            </Text>
            <Pressable onPress={() => subscriptionRenewalStore.closePanel()}>
              <Text style={{color: colors.textSecondary}}>{t('common.cancel')}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Confirmation DSI */}
        {renewal.phase === 'dsi_confirm' ? (
          <View style={styles.view8}>
            <Text style={{color: colors.textPrimary}}>
              {t('subscription.confirmWarning', {amount: amountDsi}).replace(
                /<\/?strong>/g,
                '',
              )}
            </Text>
            <Pressable
              onPress={() => { subscriptionRenewalStore.submitDsi(); }}
              disabled={renewal.submitting}
              style={[
                styles.btn,
                renewal.submitting ? styles.pressable4 : styles.pressable3,
                {backgroundColor: colors.bgDarkPremium},
              ]}
              testID="renew-dsi-confirm">
              <Text style={[styles.text9, {color: colors.goldPrestige}]}>
                {renewal.submitting
                  ? t('subscription.processing')
                  : t('subscription.confirmDebit', {amount: amountDsi})}
              </Text>
            </Pressable>
            <Pressable onPress={() => subscriptionRenewalStore.back()}>
              <Text style={{color: colors.textSecondary}}>{t('common.back')}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* FCFA loading */}
        {renewal.phase === 'fcfa_loading_networks' || renewal.phase === 'submitting' ? (
          <View style={styles.view9}>
            <ActivityIndicator color={colors.bluePrimary} />
            <Text style={[styles.text12, {color: colors.textSecondary}]}>
              {t('subscription.processing')}
            </Text>
          </View>
        ) : null}

        {/* Hosted confirm */}
        {renewal.phase === 'fcfa_hosted_confirm' ? (
          <View style={styles.view8}>
            <Text style={{color: colors.textPrimary}}>
              {t('subscription.continuePayment')}
              {renewal.catalogue
                ? ` — ${renewal.catalogue.montant} ${renewal.catalogue.devise ?? 'XOF'}`
                : ''}
            </Text>
            <Pressable
              onPress={() => { subscriptionRenewalStore.submitFcfaHosted(); }}
              disabled={renewal.submitting}
              style={[styles.btn, {backgroundColor: colors.bgDarkPremium}]}>
              <Text style={[styles.text9, {color: colors.goldPrestige}]}>
                {t('subscription.continuePayment')}
              </Text>
            </Pressable>
            <Pressable onPress={() => subscriptionRenewalStore.back()}>
              <Text style={{color: colors.textSecondary}}>{t('common.back')}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Pick network */}
        {renewal.phase === 'fcfa_pick_network' && renewal.catalogue ? (
          <View style={styles.view7}>
            <Text style={styles.text3}>
              {t('inscription.direct.network.title', {
                defaultValue: 'Choisissez un réseau',
              })}
            </Text>
            <Text style={[styles.text10, {color: colors.textSecondary}]}>
              {t('inscription.direct.launch', {
                amount: renewal.catalogue.montant,
                defaultValue: `Total : ${renewal.catalogue.montant}`,
              })}
            </Text>
            {renewal.catalogue.reseaux.map(n => (
              <Pressable
                key={n.code}
                onPress={() => subscriptionRenewalStore.selectNetwork(n)}
                style={[
                  styles.btn,
                  styles.pressable5,
                  {backgroundColor: colors.bgSurfaceAlt, borderColor: colors.borderLight},
                ]}>
                <Text style={[styles.text3, {color: colors.textPrimary}]}>
                  {n.libelle}
                </Text>
              </Pressable>
            ))}
            <Pressable onPress={() => subscriptionRenewalStore.back()}>
              <Text style={{color: colors.textSecondary}}>{t('common.back')}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Formulaire direct */}
        {renewal.phase === 'fcfa_form' && renewal.selectedNetwork && renewal.catalogue ? (
          <View style={styles.view8}>
            <Text style={styles.text3}>
              {renewal.selectedNetwork.libelle}
            </Text>
            {renewal.selectedNetwork.otpRequis &&
            renewal.selectedNetwork.instructionsOtp ? (
              <Text style={[styles.text11, {color: colors.textSecondary}]}>
                {renewal.selectedNetwork.instructionsOtp}
              </Text>
            ) : null}
            <Text style={[styles.text11, {color: colors.textMuted}]}>
              {t('inscription.fields.numeroPaiement.label', {
                defaultValue: 'Numéro de paiement',
              })}
            </Text>
            <TextInput
              value={renewal.numeroPaiement}
              onChangeText={v => subscriptionRenewalStore.setField('numeroPaiement', v)}
              keyboardType="phone-pad"
              autoComplete="tel"
              style={[styles.input, {borderColor: colors.borderLight, color: colors.textPrimary}]}
              testID="renew-numero"
            />
            {renewal.fieldErrors.numeroPaiement ? (
              <Text style={[styles.text11, {color: colors.error}]}>
                {t(renewal.fieldErrors.numeroPaiement)}
              </Text>
            ) : null}
            {renewal.selectedNetwork.otpRequis ? (
              <>
                <Text style={[styles.text11, {color: colors.textMuted}]}>
                  {t('inscription.fields.otp.label', {defaultValue: 'Code OTP'})}
                </Text>
                <TextInput
                  value={renewal.otp}
                  onChangeText={v => subscriptionRenewalStore.setField('otp', v)}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  style={[styles.input, {borderColor: colors.borderLight, color: colors.textPrimary}]}
                  testID="renew-otp"
                />
              </>
            ) : null}
            <Pressable
              onPress={() => {
                const e1 = validerChampPaiement('numeroPaiement', renewal.numeroPaiement);
                const e2 = renewal.selectedNetwork?.otpRequis
                  ? validerChampPaiement('otp', renewal.otp)
                  : null;
                if (e1 || e2) {
                  subscriptionRenewalStore.setField('numeroPaiement', renewal.numeroPaiement);
                  // set errors via direct state is limited; submit validates again
                  subscriptionRenewalStore.submitFcfaDirect();
                  return;
                }
                subscriptionRenewalStore.submitFcfaDirect();
              }}
              disabled={renewal.submitting}
              style={[styles.btn, {backgroundColor: colors.bgDarkPremium}]}
              testID="renew-submit-fcfa">
              <Text style={[styles.text9, {color: colors.goldPrestige}]}>
                {t('inscription.direct.launch', {
                  amount: renewal.catalogue.montant,
                })}
              </Text>
            </Pressable>
            <Pressable onPress={() => subscriptionRenewalStore.back()}>
              <Text style={{color: colors.textSecondary}}>{t('common.back')}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Suivi */}
        {renewal.phase === 'tracking' ? (
          <View style={styles.view10}>
            <ActivityIndicator color={colors.bluePrimary} />
            <Text style={{color: colors.textSecondary}}>
              {t('subscription.processing')}
            </Text>
            {renewal.paymentUrl ? (
              <Pressable
                onPress={() => { subscriptionRenewalStore.reopenHostedPayment(); }}
                style={[styles.btn, {backgroundColor: colors.blueLight}]}>
                <Text style={[styles.text3, {color: colors.bluePrimary}]}>
                  {t('subscription.reopenPayment', {
                    defaultValue: 'Rouvrir la page de paiement',
                  })}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {renewal.phase === 'tracking_timeout' ? (
          <View style={styles.view8}>
            <Text style={{color: colors.warning}}>
              {t('subscription.stillPending', {
                defaultValue:
                  'Paiement toujours en attente. Vous pouvez vérifier ou recommencer.',
              })}
            </Text>
            <Pressable
              onPress={() => { subscriptionRenewalStore.verifyNow(); }}
              style={[styles.btn, {backgroundColor: colors.blueLight}]}>
              <Text style={[styles.text3, {color: colors.bluePrimary}]}>
                {t('subscription.verifyNow', {defaultValue: 'Vérifier maintenant'})}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => subscriptionRenewalStore.restartAfterTimeout()}
              style={[styles.btn, {backgroundColor: colors.bgSurfaceAlt}]}>
              <Text style={[styles.text3, {color: colors.textPrimary}]}>
                {t('subscription.restart', {defaultValue: 'Recommencer'})}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Historique */}
      <View
        style={[
          styles.card,
          styles.view2,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}>
        <Text
          style={[styles.text13, {color: colors.textPrimary}]}>
          {t('subscription.historyTitle')}
        </Text>
        {abonnement.renouvellements.length === 0 ? (
          <Text style={[styles.text10, {color: colors.textSecondary}]}>
            {t('subscription.historyEmpty')}
          </Text>
        ) : (
          abonnement.renouvellements.map((item, idx) => (
            <View
              key={`${item.date}-${idx}`}
              style={[
                styles.view12,
                idx < abonnement.renouvellements.length - 1 ? {borderBottomWidth: StyleSheet.hairlineWidth} : styles.view11,
                {borderBottomColor: colors.borderLight},
              ]}>
              <View style={styles.view13}>
                <Text style={[styles.text3, {color: colors.textPrimary}]}>
                  {formatDate(item.date, locale)}
                </Text>
                <Text style={{color: colors.textSecondary}}>
                  {statusLabel(t, item.statut)}
                </Text>
              </View>
              <Text style={[styles.text14, {color: colors.textSecondary}]}>
                {t('subscription.modeLabel')} {modeLabel(item.modePaiement, t)}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  card: {borderWidth: 1},
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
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
  text2: {textAlign: 'center'},
  pressable1: {marginTop: 16},
  text3: {fontWeight: '600'},
  scrollView1: {flex: 1, backgroundColor: 'transparent'},
  scrollView2: {padding: 16, paddingBottom: 32, gap: 16},
  view2: {padding: 16},
  text4: {fontSize: 11, fontWeight: '700'},
  view3: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8},
  text5: {fontFamily: 'Fraunces-Bold', fontSize: 20, flex: 1},
  text6: {fontWeight: '700', fontSize: 12},
  view4: {flexDirection: 'row', gap: 8},
  view5: {flex: 1, padding: 12, justifyContent: 'space-between'},
  text7: {fontSize: 11},
  text8: {marginTop: 4, fontWeight: '700', fontSize: 13},
  view6: {padding: 16, gap: 12},
  pressable2: {opacity: 0.5},
  pressable3: {opacity: 1},
  text9: {fontWeight: '700'},
  text10: {fontSize: 13},
  view7: {gap: 8},
  text11: {fontSize: 12},
  view8: {gap: 10},
  pressable4: {opacity: 0.6},
  view9: {alignItems: 'center', padding: 12},
  text12: {marginTop: 8},
  pressable5: {borderWidth: 1},
  view10: {gap: 10, alignItems: 'center'},
  text13: {fontFamily: 'Fraunces-Bold', fontSize: 16, marginBottom: 12},
  view11: {borderBottomWidth: 0},
  view12: {paddingVertical: 10},
  view13: {flexDirection: 'row', justifyContent: 'space-between'},
  text14: {fontSize: 12, marginTop: 2},
});
