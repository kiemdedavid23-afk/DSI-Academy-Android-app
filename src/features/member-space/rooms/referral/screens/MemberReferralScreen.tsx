/**
 * Pièce Parrainage (L3b).
 */

import React, {useCallback, useEffect, useState, useSyncExternalStore} from 'react';
import {
  View,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Share,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import {Text, useTheme, Icon} from '@shared/designsystem';
import {PageHeader} from '../../../components/PageHeader';
import {useTranslation} from '@shared/i18n';
import {
  referralStore,
  buildReferralInviteLink,
} from '@shared/store/referralStore';
import {referralLevel} from '@core/utils/referralLevel';
import {dsiToFcfa} from '@core/utils/dsi';
import {usePreferences} from '@shared/preferences';
import {bannerStore, getDisplayPricing} from '@shared/store';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(locale);
  } catch {
    return '—';
  }
}

export function MemberReferralScreen() {
  const {t, i18n} = useTranslation();
  const {colors, radii, glass} = useTheme();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
  const fmt = (n: number) => new Intl.NumberFormat(locale).format(n);

  const st = useSyncExternalStore(
    cb => referralStore.subscribe(() => cb()),
    () => referralStore.getState(),
    () => referralStore.getState(),
  );
  const {reduceMotion} = usePreferences();
  const pricing = getDisplayPricing();

  const [rulesOpen, setRulesOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    referralStore.load();
  }, []);

  useEffect(() => {
    if (copyError) {
      bannerStore.notify({tone: 'error', type: 'referral-copy', message: copyError});
    }
  }, [copyError]);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  const data = st.data;
  const loading = st.status === 'loading' && !data;
  const inviteLink = buildReferralInviteLink(data?.codeParrainagePersonnel);
  const levelInfo = referralLevel(data?.filleulsDirectsActifs ?? 0);

  const onCopy = useCallback(async () => {
    setCopyError(null);
    if (!inviteLink) return;
    try {
      Clipboard.setString(inviteLink);
      setCopied(true);
    } catch {
      setCopyError(t('referral.copyError'));
    }
  }, [inviteLink, t]);

  const onShare = useCallback(async () => {
    if (!inviteLink) return;
    try {
      await Share.share({
        message: `${t('referral.shareText')}\n${inviteLink}`,
      });
    } catch {
      /* user dismissed */
    }
  }, [inviteLink, t]);

  const toggleRules = () => {
    if (!reduceMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setRulesOpen(o => !o);
  };

  if (loading) {
    return (
      <View style={[styles.center, styles.view1]} testID="referral-skeleton">
        <ActivityIndicator color={colors.bluePrimary} />
        <Text style={[styles.text1, {color: colors.textSecondary}]}>
          {t('referral.loading')}
        </Text>
      </View>
    );
  }

  if (st.status === 'error' && !data) {
    return (
      <View style={[styles.center, styles.view1]} testID="referral-error">
        <Text style={[styles.text2, {color: colors.textSecondary}]}>
          {typeof st.error === 'string' && st.error.includes('.')
            ? t(st.error)
            : String(st.error ?? t('referral.errorLoad'))}
        </Text>
        <Pressable
          onPress={() => { referralStore.load({force: true}); }}
          style={[styles.btn, styles.pressable1, {backgroundColor: colors.bgDarkPremium}]}>
          <Text style={[styles.text3, {color: colors.goldPrestige}]}>
            {t('common.retry')}
          </Text>
        </Pressable>
      </View>
    );
  }

  const code = data?.codeParrainagePersonnel ?? '—';
  const hasFilleuls = (data?.filleulsDirectsTotal ?? 0) > 0;

  return (
    <ScrollView
      style={styles.scrollView1}
      contentContainerStyle={styles.scrollView2}
      refreshControl={
        <RefreshControl
          refreshing={st.status === 'loading'}
          onRefresh={() => { referralStore.load({force: true}); }}
        />
      }
      testID="screen-referral">
      <PageHeader
        title={t('referral.title')}
        subtitle={t('referral.subtitle')}
        icon="ReferralIcon"
      />

      {/* Héros sombre */}
      <View
        style={[styles.view2, {backgroundColor: colors.bgDarkPremium, borderRadius: radii.lg}]}>
        <Text style={[styles.text4, {color: colors.goldPrestige}]}>
          {t('referral.code')}
        </Text>
        <Text
          style={[styles.text5, {color: colors.textOnDark}]}
          accessibilityLabel={t('referral.code')}>
          {code}
        </Text>
        <Text style={[styles.text6, {color: colors.textOnDark}]}>
          {hasFilleuls
            ? `${fmt(data!.filleulsDirectsActifs)} / ${fmt(data!.filleulsDirectsTotal)} ${t('referral.statActive')}`
            : t('referral.heroEmpty')}
        </Text>
      </View>

      {/* Invitation */}
      <View
        style={[styles.view3, {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg}]}>
        <Text style={[styles.text3, {color: colors.textPrimary}]}>
          {t('referral.linkLabel')}
        </Text>
        <View
          style={[
            styles.view4,
            {borderColor: colors.borderLight, borderRadius: radii.md, backgroundColor: colors.bgSurfaceAlt},
          ]}>
          <Text
            selectable
            style={[styles.text7, {color: colors.textSecondary}]}
            numberOfLines={2}>
            {inviteLink || '—'}
          </Text>
        </View>
        <View style={styles.view5}>
          <Pressable
            onPress={() => { onCopy(); }}
            style={[styles.btn, styles.pressable2, {backgroundColor: colors.bgDarkPremium}]}
            accessibilityRole="button"
            accessibilityLabel={copied ? t('referral.copied') : t('referral.copy')}
            testID="referral-copy">
            <Icon
              name={copied ? 'CheckIcon' : 'CopyIcon'}
              size={18}
              color={colors.goldPrestige}
            />
            <Text style={[styles.text8, {color: colors.goldPrestige}]}>
              {copied ? t('referral.copied') : t('referral.copy')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => { onShare(); }}
            style={[styles.btn, styles.pressable2, {backgroundColor: colors.blueLight}]}
            accessibilityRole="button"
            testID="referral-share">
            <Icon name="ShareIcon" size={18} color={colors.bluePrimary} />
            <Text style={[styles.text8, {color: colors.bluePrimary}]}>
              {t('referral.share')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Progression */}
      <View
        style={[styles.view6, {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg}]}>
        <Text style={[styles.text3, {color: colors.textPrimary}]}>
          {t('referral.progressTitle')}
        </Text>
        {!hasFilleuls ? (
          <Text style={{color: colors.textSecondary}}>{t('referral.progressEmpty')}</Text>
        ) : (
          <>
            <Text style={[styles.text7, {color: colors.textSecondary}]}>
              {fmt(data!.filleulsDirectsActifs)} {t('referral.statActive')} ·{' '}
              {fmt(data!.filleulsDirectsTotal)} {t('referral.statDirect')}
            </Text>
            <View
              style={[styles.view7, {backgroundColor: colors.bgSurfaceAlt}]}
              accessibilityRole="progressbar"
              accessibilityValue={{
                min: 0,
                max: 100,
                now: Math.round(levelInfo.progress * 100),
              }}>
              <View
                style={[
                  styles.view8,
                  {width: `${Math.round(levelInfo.progress * 100)}%`, backgroundColor: colors.goldPrestige},
                ]}
              />
            </View>
            <Text style={[styles.text9, {color: colors.textMuted}]}>
              {t('referral.progressCaption', {
                percent: Math.round(levelInfo.progress * 100),
              })}{' '}
              · {levelInfo.level}
              {levelInfo.nextThreshold != null
                ? ` → ${levelInfo.nextThreshold}`
                : ''}
            </Text>
          </>
        )}
      </View>

      {/* Récompenses stats Worker */}
      <View style={styles.view9}>
        {[
          {
            label: t('referral.statReward1'),
            value: fmt(data?.recompensesNiveau1Dsi ?? 0),
          },
          {
            label: t('referral.statReward2'),
            value: fmt(data?.recompensesNiveau2Dsi ?? 0),
          },
          {
            label: t('referral.statTotal'),
            value: fmt(data?.totalDsiParrainage ?? 0),
          },
        ].map(c => (
          <View
            key={c.label}
            style={[
              styles.view10,
              {borderRadius: radii.md, backgroundColor: glass.bg, borderColor: glass.border},
            ]}>
            <Text style={[styles.text10, {color: colors.textSecondary}]} numberOfLines={2}>
              {c.label}
            </Text>
            <Text
              style={[styles.text11, {color: colors.homeGold}]}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Règles repliables */}
      <View
        style={[styles.view11, {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg}]}>
        <Pressable
          onPress={toggleRules}
          style={styles.pressable3}
          accessibilityRole="button"
          accessibilityState={{expanded: rulesOpen}}>
          <Text style={[styles.text8, {color: colors.textPrimary}]}>
            {t('referral.rulesTitle')}
          </Text>
          <View
            style={{
              transform: [{rotate: rulesOpen ? '180deg' : '0deg'}],
            }}>
            <Icon name="ChevronDownIcon" size={20} color={colors.textSecondary} />
          </View>
        </Pressable>
        {rulesOpen ? (
          <View style={styles.view12}>
            <View style={styles.view13}>
              <Text style={[styles.text8, {color: colors.bluePrimary}]}>
                {t('referral.level1')}
              </Text>
              <Text style={[styles.text12, {color: colors.homeGold}]}>
                {fmt(pricing.referralRewardN1Dsi)} DSI
                <Text style={[styles.text13, {color: colors.textSecondary}]}>
                  {' '}
                  ({fmt(dsiToFcfa(pricing.referralRewardN1Dsi))} FCFA)
                </Text>
              </Text>
              <Text style={[styles.text7, {color: colors.textSecondary}]}>
                {t('referral.level1Desc')}
              </Text>
            </View>
            <View style={styles.view13}>
              <Text style={[styles.text8, {color: colors.bluePrimary}]}>
                {t('referral.level2')}
              </Text>
              <Text style={[styles.text12, {color: colors.homeGold}]}>
                {fmt(pricing.referralRewardN2Dsi)} DSI
                <Text style={[styles.text13, {color: colors.textSecondary}]}>
                  {' '}
                  ({fmt(dsiToFcfa(pricing.referralRewardN2Dsi))} FCFA)
                </Text>
              </Text>
              <Text style={[styles.text7, {color: colors.textSecondary}]}>
                {t('referral.level2Desc')}
              </Text>
            </View>
            <Text style={[styles.text9, {color: colors.textMuted}]}>
              {t('referral.reminderText')}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Historique */}
      <View
        style={[styles.view6, {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg}]}>
        <Text
          style={[styles.text14, {color: colors.textPrimary}]}>
          {t('referral.historyTitle')}
        </Text>
        {!data?.historique?.length ? (
          <Text style={{color: colors.textSecondary}}>{t('referral.emptyHistory')}</Text>
        ) : (
          data.historique.map((item, idx) => {
            const isN1 = item.type === 'gain_parrainage_n1';
            const isN2 = item.type === 'gain_parrainage_n2';
            const typeLabel = isN1
              ? t('referral.typeLevel1')
              : isN2
                ? t('referral.typeLevel2')
                : item.type || '—';
            return (
              <View
                key={`${item.date}-${idx}`}
                style={[
                  styles.view15,
                  idx < data.historique.length - 1 ? {borderBottomWidth: StyleSheet.hairlineWidth} : styles.view14,
                  {borderBottomColor: colors.borderLight},
                ]}>
                <View
                  style={styles.view16}>
                  <View
                    style={[
                      styles.view17,
                      {backgroundColor: isN1
                        ? colors.blueLight
                        : isN2
                          ? colors.goldLight
                          : colors.bgSurfaceAlt},
                    ]}>
                    <Text
                      style={[
                        styles.text15,
                        {color: isN1
                          ? colors.bluePrimary
                          : isN2
                            ? colors.badgeActiveText
                            : colors.textSecondary},
                      ]}>
                      {typeLabel}
                    </Text>
                  </View>
                  <Text
                    style={[styles.text8, {color: colors.homeGold}]}>
                    {item.montant != null ? `+${fmt(item.montant)}` : '—'} DSI
                  </Text>
                </View>
                <Text style={[styles.text9, {color: colors.textSecondary}]}>
                  {item.identifiantDsiFilleul || '—'} · {formatDate(item.date, locale)}
                </Text>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  btn: {
    paddingVertical: 12,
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
  view2: {padding: 20, gap: 10},
  text4: {fontSize: 12, fontWeight: '700'},
  text5: {fontFamily: 'Fraunces-Bold', fontSize: 28, letterSpacing: 1},
  text6: {opacity: 0.85},
  view3: {borderWidth: 1, padding: 16, gap: 12},
  view4: {borderWidth: 1, padding: 12},
  text7: {fontSize: 13},
  view5: {flexDirection: 'row', gap: 10},
  pressable2: {flex: 1, flexDirection: 'row', gap: 8, justifyContent: 'center'},
  text8: {fontWeight: '700'},
  view6: {borderWidth: 1, padding: 16, gap: 10},
  view7: {height: 10, borderRadius: 5, overflow: 'hidden'},
  view8: {height: '100%'},
  text9: {fontSize: 12},
  view9: {flexDirection: 'row', gap: 8},
  view10: {flex: 1, padding: 12, borderWidth: 1},
  text10: {fontSize: 11},
  text11: {marginTop: 6, fontFamily: 'Fraunces-Bold', fontSize: 18},
  view11: {borderWidth: 1, overflow: 'hidden'},
  pressable3: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  view12: {paddingHorizontal: 16, paddingBottom: 16, gap: 12},
  view13: {gap: 4},
  text12: {fontFamily: 'Fraunces-Bold', fontSize: 22},
  text13: {fontSize: 14},
  text14: {fontFamily: 'Fraunces-Bold', fontSize: 16},
  view14: {borderBottomWidth: 0},
  view15: {paddingVertical: 10, gap: 4},
  view16: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  view17: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6},
  text15: {fontSize: 11, fontWeight: '700'},
});
