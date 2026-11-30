/** Carte horizontale d'une commande : vignette, titre, date, prix, statut, actions. */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {formatDsiAmount} from '../logic/format';
import {formatOrderDate, orderTitle} from '../logic/purchases';
import type {CommerceOrder} from '../store/commerceTypes';
import {OrderStatusBadge} from './OrderStatusBadge';
import {ProductCover} from './ProductCover';

export type PurchaseRowProps = {
  order: CommerceOrder;
  /** Boutons et messages propres à l'écran (vérifier, ouvrir). */
  children?: React.ReactNode;
};

const THUMB = 72;

export function PurchaseRow({order, children}: PurchaseRowProps) {
  const {t, i18n} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const {title, more} = orderTitle(order);
  const name = title ?? t('mp.orders.fallbackTitle');
  return (
    <View
      testID={`order-${order.id}`}
      style={[
        styles.view1,
        {backgroundColor: colors.bgSurface, borderColor: colors.borderLight, borderRadius: radii.md, gap: spacing.sm, marginHorizontal: spacing.xl, padding: spacing.md},
      ]}>
      <View style={[styles.view2, {gap: spacing.md}]}>
        <View style={{width: THUMB}}>
          <ProductCover coverUrl={null} title={name} aspect={1} initialVariant="title" />
        </View>
        <View style={[styles.view3, {gap: spacing.xs}]}>
          <Text variant="cardTitle" numberOfLines={2}>
            {more > 0 ? `${name} +${more}` : name}
          </Text>
          <Text variant="caption" color="secondary">
            {[
              order.createdAt ? formatOrderDate(order.createdAt, i18n.language) : null,
              t('commerce.priceDsi', {amount: formatDsiAmount(order.totalDsi)}),
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          <OrderStatusBadge order={order} />
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderWidth: 1},
  view2: {flexDirection: 'row'},
  view3: {flex: 1},
});
