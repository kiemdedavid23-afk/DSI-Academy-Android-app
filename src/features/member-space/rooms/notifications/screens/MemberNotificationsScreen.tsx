/**
 * Boîte de notifications In-App (L3d).
 */

import React, {useCallback, useEffect, useSyncExternalStore} from 'react';
import {
  View,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  AppState,
} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {PageHeader} from '../../../components/PageHeader';
import {useTranslation} from '@shared/i18n';
import {
  notificationsStore,
  connectivityStore,
  type AppNotification,
} from '@shared/store';
import type {ColorTokens} from '@shared/designsystem';

function formatNotifDate(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleDateString(locale, {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function badgeMeta(
  n: AppNotification,
  colors: ColorTokens,
): {labelKey: string; bg: string; fg: string} {
  const type = (n.type || '').toLowerCase();
  if (type === 'maintenance') {
    return {
      labelKey: 'notifications.badge.maintenance',
      bg: colors.warningBg,
      fg: colors.warningText,
    };
  }
  if (type === 'urgent' || type === 'alerte') {
    return {
      labelKey: 'notifications.badge.urgent',
      bg: colors.errorBg,
      fg: colors.errorTitle,
    };
  }
  if (n.origin === 'admin') {
    return {
      labelKey: 'notifications.badge.announce',
      bg: colors.infoBg,
      fg: colors.info,
    };
  }
  if (n.origin === 'event') {
    return {
      labelKey: 'notifications.badge.activity',
      bg: colors.infoBg,
      fg: colors.info,
    };
  }
  return {
    labelKey: 'notifications.badge.default',
    bg: colors.bgSurfaceAlt,
    fg: colors.textSecondary,
  };
}

export function MemberNotificationsScreen() {
  const {t, i18n} = useTranslation();
  const {colors, glass, elevation} = useTheme();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
  const online = useSyncExternalStore(
    connectivityStore.subscribe,
    () => connectivityStore.isOnline(),
    () => true,
  );
  const st = useSyncExternalStore(
    notificationsStore.subscribe,
    () => notificationsStore.getState(),
  );

  const refresh = useCallback(() => {
    notificationsStore.refresh();
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const renderItem = ({item}: {item: AppNotification}) => {
    const unread = item.status !== 'read';
    const badge = badgeMeta(item, colors);
    return (
      <Pressable
        onPress={() => {
          if (unread && online) notificationsStore.markRead(item.id);
        }}
        disabled={!unread || !online}
        style={[
          styles.pressable1,
          {backgroundColor: glass.bg, borderColor: colors.borderLight, borderLeftColor: unread ? colors.goldPrestige : colors.notifBlue, shadowColor: elevation.shadowColor, shadowOffset: {width: 0, height: 1}},
        ]}
        testID={`notif-${item.id}`}>
        <View style={styles.view1}>
          <View
            style={[styles.view2, {backgroundColor: badge.bg}]}>
            <Text
              style={[styles.text1, {color: badge.fg}]}>
              {t(badge.labelKey)}
            </Text>
          </View>
          <Text style={[styles.text2, {color: colors.textSlate500}]}>
            {formatNotifDate(item.createdAt, locale)}
          </Text>
          {unread ? (
            <View
              style={[styles.view3, {backgroundColor: colors.goldPrestige}]}
            />
          ) : null}
        </View>
        <Text style={[styles.text3, {color: colors.textPrimary}]}>
          {item.title}
        </Text>
        {item.body ? (
          <Text
            style={[styles.text4, {color: colors.textSlate700}]}>
            {item.body}
          </Text>
        ) : null}
      </Pressable>
    );
  };

  if (st.status === 'loading' && st.items.length === 0) {
    return (
      <View style={[styles.center, styles.view4]} testID="notifications-loading">
        <ActivityIndicator size="large" color={colors.notifBlue} />
        <Text style={[styles.text5, {color: colors.textSecondary}]}>
          {t('notifications.loading')}
        </Text>
      </View>
    );
  }

  if (
    (st.status === 'error' || st.status === 'unavailable') &&
    st.items.length === 0
  ) {
    return (
      <View
        style={[styles.view5, {backgroundColor: colors.errorBg, borderColor: colors.errorBorder}]}
        testID="notifications-error">
        <Text style={[styles.text3, {color: colors.errorTitle}]}>
          {t('notifications.errorTitle')}
        </Text>
        <Text
          style={[styles.text6, {color: colors.dangerPanelText}]}>
          {st.errorMessage ? t(st.errorMessage) : t('notifications.emptyMessage')}
        </Text>
        <Pressable
          onPress={refresh}
          style={[styles.pressable2, {backgroundColor: colors.notifBlue}]}>
          <Text style={[styles.text7, {color: colors.textOnPrimary}]}>
            {t('common.retry')}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      testID="screen-notifications"
      data={st.items}
      keyExtractor={i => i.id}
      contentContainerStyle={styles.flatList1}
      ItemSeparatorComponent={ItemGap}
      ListHeaderComponent={
        <PageHeader
          title={t('notifications.title')}
          subtitle={t('notifications.subtitle')}
          icon="BellIcon"
        />
      }
      ListEmptyComponent={
        <View
          style={[styles.view7, {backgroundColor: glass.bg, borderColor: glass.border}]}>
          <Text style={[styles.text3, {color: colors.textPrimary}]}>
            {t('notifications.emptyTitle')}
          </Text>
          <Text
            style={[styles.text8, {color: colors.textSecondary}]}>
            {t('notifications.emptyMessage')}
          </Text>
        </View>
      }
      ListFooterComponent={
        st.hasMore ? (
          <Pressable
            onPress={() => { notificationsStore.loadMore(); }}
            style={styles.pressable3}>
            <Text style={[styles.text9, {color: colors.bluePrimary}]}>
              {t('notifications.loadMore', {defaultValue: 'Charger plus'})}
            </Text>
          </Pressable>
        ) : undefined
      }
      refreshControl={
        <RefreshControl refreshing={st.status === 'loading'} onRefresh={refresh} />
      }
      renderItem={renderItem}
    />
  );
}

function ItemGap() {
  return <View style={styles.view6} />;
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  pressable1: {
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 24,
    gap: 12,
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  view1: {flexDirection: 'row', alignItems: 'center', gap: 12},
  view2: {paddingVertical: 4, paddingHorizontal: 10, borderRadius: 6},
  text1: {fontSize: 12, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase'},
  text2: {fontSize: 12, fontWeight: '500'},
  view3: {width: 10, height: 10, borderRadius: 5, marginLeft: 'auto'},
  text3: {fontSize: 18, fontWeight: '700'},
  text4: {fontSize: 14, lineHeight: 22.4},
  view4: {padding: 40},
  text5: {marginTop: 12},
  view5: {
    margin: 24,
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  text6: {fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 500},
  pressable2: {marginTop: 8, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8},
  text7: {fontWeight: '600', fontSize: 14},
  flatList1: {padding: 16, gap: 16, paddingBottom: 32},
  view6: {height: 16},
  view7: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 12,
  },
  text8: {fontSize: 14, textAlign: 'center', lineHeight: 21},
  pressable3: {padding: 16, alignItems: 'center'},
  text9: {fontWeight: '600'},
});
