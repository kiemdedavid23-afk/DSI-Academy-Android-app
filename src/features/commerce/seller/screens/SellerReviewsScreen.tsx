/**
 * Avis reçus (lot S8) : note moyenne, répartition de 5 à 1 étoiles, puis liste
 * paginée du plus récent au plus ancien. Auteur inconnu : « Acheteur ».
 * Commentaire ou produit absents : omis.
 */

import React, {useEffect, useSyncExternalStore} from 'react';
import {FlatList, View, StyleSheet} from 'react-native';
import {ErrorState, LoadingState, Text, useSellerColors, sellerMetrics} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {formatOrderDate} from '../../logic/purchases';
import {SellerStars} from '../components/SellerStars';
import {SellerSubHeader} from '../components/SellerSubHeader';
import {overviewErrorKey} from '../logic/sellerFormat';
import {distributionRows, filledStars, formatRating} from '../logic/sellerMore';
import {sellerReviews, sellerReviewsStore} from '../store/sellerReviewsStore';

const R = 'commerce.sellerSpace.reviews';

export type SellerReviewsScreenProps = {
  header: React.ReactNode;
  onBack: () => void;
};

export function SellerReviewsScreen({header, onBack}: SellerReviewsScreenProps) {
  const sellerColors = useSellerColors();
  const {t, i18n} = useTranslation();
  const s = useSyncExternalStore(
    cb => sellerReviewsStore.subscribe(() => cb()),
    sellerReviewsStore.getState,
  );

  useEffect(() => {
    sellerReviews.load();
  }, []);

  const summary = s.summary;
  const rating = summary ? formatRating(summary.rating, i18n.language) : null;

  const top = (
    <View style={styles.view1}>
      <SellerSubHeader
        title={t(`${R}.title`)}
        backLabel={t('commerce.sellerSpace.tabs.more')}
        onBack={onBack}
        testID="seller-reviews-back"
      />
      {summary ? (
        <View
          testID="seller-reviews-summary"
          style={[
            styles.view2,
            {borderColor: sellerColors.border, borderRadius: sellerMetrics.cardRadius, marginHorizontal: sellerMetrics.margin, padding: sellerMetrics.cardPadding},
          ]}>
          <View style={styles.view3}>
            <Text variant="display" style={{color: sellerColors.ink}}>
              {rating ?? t(`${R}.noRating`)}
            </Text>
            <View style={styles.view4}>
              <SellerStars filled={summary.rating === null ? 0 : filledStars(summary.rating)} size={18} />
              <Text variant="caption" style={{color: sellerColors.inkMuted}}>
                {t(`${R}.count`, {count: summary.ratingCount})}
              </Text>
            </View>
          </View>
          {distributionRows(summary).map(row => (
            <View key={row.star} style={styles.view5} testID={`seller-reviews-dist-${row.star}`}>
              <Text variant="caption" style={[styles.text1, {color: sellerColors.inkMuted}]}>
                {row.star}
              </Text>
              <View style={[styles.view6, {backgroundColor: sellerColors.surfaceMuted}]}>
                <View style={[
                  styles.view7,
                  {backgroundColor: sellerColors.accentDot, width: `${Math.round(row.ratio * 100)}%`},
                ]} />
              </View>
              <Text variant="caption" style={[styles.text2, {color: sellerColors.inkMuted}]}>
                {row.count}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  let body: React.ReactNode = null;
  if (s.status === 'error' && s.items.length === 0 && !summary) {
    body = (
      <ErrorState
        message={t(overviewErrorKey(s.error))}
        retryLabel={t('common.retry')}
        onRetry={() => { sellerReviews.load(); }}
        testID="seller-reviews-error"
      />
    );
  } else if (s.status !== 'success' && !summary) {
    body = <LoadingState accessibilityLabel={t('content.loading')} testID="seller-reviews-loading" />;
  } else if (s.items.length === 0) {
    body = (
      <Text variant="bodySmall" style={[
        styles.text3,
        {color: sellerColors.inkMuted, padding: sellerMetrics.margin},
      ]} testID="seller-reviews-empty">
        {t(`${R}.empty`)}
      </Text>
    );
  }

  return (
    <FlatList
      data={s.items}
      keyExtractor={r => r.id}
      style={[styles.flatList1, {backgroundColor: sellerColors.bg}]}
      contentContainerStyle={styles.flatList2}
      testID="seller-reviews"
      ListHeaderComponent={
        <>
          {header}
          {top}
          {body}
        </>
      }
      onEndReached={() => { sellerReviews.loadMore(); }}
      onEndReachedThreshold={0.5}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
      ListFooterComponent={s.loadingMore ? <LoadingState accessibilityLabel={t('content.loading')} /> : undefined}
      renderItem={({item}) => (
        <View
          testID={`seller-review-${item.id}`}
          style={[
            styles.view8,
            {borderBottomColor: sellerColors.border, paddingHorizontal: sellerMetrics.margin},
          ]}>
          <View style={styles.view5}>
            <SellerStars filled={filledStars(item.rating)} />
            <Text variant="caption" accessibilityLabel={t(`${R}.ratingLabel`, {rating: item.rating})} style={{color: sellerColors.inkMuted}}>
              {item.createdAt ? formatOrderDate(item.createdAt, i18n.language) : ''}
            </Text>
          </View>
          {item.comment ? (
            <Text variant="bodySmall" style={{color: sellerColors.ink}}>
              {item.comment}
            </Text>
          ) : null}
          <Text variant="caption" numberOfLines={1} style={{color: sellerColors.inkMuted}}>
            {[item.authorDisplayName ?? t('commerce.sellerSpace.overview.buyerFallback'), item.listingTitle]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  view1: {gap: 16},
  view2: {borderWidth: 1, gap: 12},
  view3: {alignItems: 'center', flexDirection: 'row', gap: 12},
  view4: {gap: 4},
  view5: {alignItems: 'center', flexDirection: 'row', gap: 8},
  text1: {width: 12},
  view6: {borderRadius: 9999, flex: 1, height: 8, overflow: 'hidden'},
  view7: {borderRadius: 9999, height: 8},
  text2: {minWidth: 24, textAlign: 'right'},
  text3: {textAlign: 'center'},
  flatList1: {flex: 1},
  flatList2: {paddingBottom: 32},
  view8: {borderBottomWidth: 1, gap: 4, paddingVertical: 14},
});
