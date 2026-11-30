/**
 * Mes gains (lot S8) : solde réel du Paiement (disponible, en attente), bouton
 * « Retirer » vers « Mes retraits » (D10), journal des crédits paginé. 503
 * `CONFIG` : « solde momentanément indisponible », sans aucun chiffre (D14).
 * Montants du Worker en DSI, affichés en FCFA (D20).
 */

import React, {useEffect, useSyncExternalStore} from 'react';
import {FlatList, View, StyleSheet} from 'react-native';
import {ErrorState, LoadingState, Text, useSellerColors, sellerMetrics} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {formatOrderDate} from '../../logic/purchases';
import {SellerPillButton} from '../components/SellerPillButton';
import {SellerSubHeader} from '../components/SellerSubHeader';
import {formatFcfaFromDsi, overviewErrorKey} from '../logic/sellerFormat';
import {ledgerTypeKey} from '../logic/sellerMore';
import {sellerEarnings, sellerEarningsStore} from '../store/sellerEarningsStore';

const E = 'commerce.sellerSpace.earnings';
const O = 'commerce.sellerSpace.overview';

export type SellerEarningsScreenProps = {
  header: React.ReactNode;
  onBack: () => void;
  onWithdraw: () => void;
};

export function SellerEarningsScreen({header, onBack, onWithdraw}: SellerEarningsScreenProps) {
  const sellerColors = useSellerColors();
  const {t, i18n} = useTranslation();
  const s = useSyncExternalStore(
    cb => sellerEarningsStore.subscribe(() => cb()),
    sellerEarningsStore.getState,
  );

  useEffect(() => {
    sellerEarnings.load();
  }, []);

  const cur = t(`${O}.currency`);
  const amount = (dsi: number) => `${formatFcfaFromDsi(dsi)} ${cur}`;
  const ready = s.status === 'success' && s.availableDsi !== null;

  const top = (
    <View style={styles.view1}>
      <SellerSubHeader
        title={t(`${E}.title`)}
        backLabel={t('commerce.sellerSpace.tabs.more')}
        onBack={onBack}
        testID="seller-earnings-back"
      />
      {ready ? (
        <View
          testID="seller-earnings-balance"
          style={[
            styles.view2,
            {borderColor: sellerColors.border, borderRadius: sellerMetrics.cardRadius, marginHorizontal: sellerMetrics.margin, padding: sellerMetrics.cardPadding},
          ]}>
          <Text variant="bodySmall" style={{color: sellerColors.inkMuted}}>
            {t(`${E}.available`)}
          </Text>
          <Text variant="display" style={{color: sellerColors.ink}} testID="seller-earnings-available">
            {amount(s.availableDsi ?? 0)}
          </Text>
          <Text variant="bodySmall" style={{color: sellerColors.inkMuted}} testID="seller-earnings-pending">
            {t(`${E}.pending`, {amount: amount(s.pendingDsi)})}
          </Text>
          <SellerPillButton label={t(`${O}.withdraw`)} tone="orange" onPress={onWithdraw} testID="seller-earnings-withdraw" />
        </View>
      ) : null}
      {ready ? (
        <Text variant="subtitle" accessibilityRole="header" style={{color: sellerColors.ink, paddingHorizontal: sellerMetrics.margin}}>
          {t(`${E}.history`)}
        </Text>
      ) : null}
    </View>
  );

  let body: React.ReactNode = null;
  if (s.status === 'error') {
    body = (
      <ErrorState
        message={t(overviewErrorKey(s.error))}
        retryLabel={t('common.retry')}
        onRetry={() => { sellerEarnings.load(); }}
        testID="seller-earnings-error"
      />
    );
  } else if (!ready) {
    body = <LoadingState accessibilityLabel={t('content.loading')} testID="seller-earnings-loading" />;
  } else if (s.ledger.length === 0) {
    body = (
      <Text variant="bodySmall" style={[
        styles.text1,
        {color: sellerColors.inkMuted, padding: sellerMetrics.margin},
      ]} testID="seller-earnings-empty">
        {t(`${E}.empty`)}
      </Text>
    );
  }

  return (
    <FlatList
      data={ready ? s.ledger : []}
      keyExtractor={e => e.id}
      style={[styles.flatList1, {backgroundColor: sellerColors.bg}]}
      contentContainerStyle={styles.flatList2}
      testID="seller-earnings"
      ListHeaderComponent={
        <>
          {header}
          {top}
          {body}
        </>
      }
      onEndReached={() => { sellerEarnings.loadMore(); }}
      onEndReachedThreshold={0.5}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
      ListFooterComponent={s.loadingMore ? <LoadingState accessibilityLabel={t('content.loading')} /> : undefined}
      renderItem={({item}) => (
        <View
          testID={`seller-ledger-${item.id}`}
          style={[
            styles.view3,
            {borderBottomColor: sellerColors.border, paddingHorizontal: sellerMetrics.margin},
          ]}>
          <View style={styles.view4}>
            <Text variant="bodySmallStrong" numberOfLines={1} style={{color: sellerColors.ink}}>
              {item.listingTitle ?? t(ledgerTypeKey(item.type))}
            </Text>
            <Text variant="caption" numberOfLines={1} style={{color: sellerColors.inkMuted}}>
              {[t(ledgerTypeKey(item.type)), item.createdAt ? formatOrderDate(item.createdAt, i18n.language) : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          <Text variant="bodySmallStrong" style={{color: item.amountDsi >= 0 ? sellerColors.positiveText : sellerColors.negativeText}}>
            {item.amountDsi >= 0 ? '+' : '−'}
            {amount(Math.abs(item.amountDsi))}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  view1: {gap: 16},
  view2: {borderWidth: 1, gap: 8},
  text1: {textAlign: 'center'},
  flatList1: {flex: 1},
  flatList2: {paddingBottom: 32},
  view3: {
    alignItems: 'center',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 64,
    paddingVertical: 12,
  },
  view4: {flex: 1},
});
