/**
 * Discussions (reprend site : CommunityChatsPage.jsx) : recherche locale en pilule,
 * filtres Toutes / Privées / Groupes / Espaces, lignes de discussion, bouton
 * « Nouvelle », mise à jour en direct (WebSocket). Le Support s'ajoute au lot C6.
 */

import React, {useEffect, useMemo, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, ScrollView, View, StyleSheet} from 'react-native';
import type {ConversationSummary} from '../store/communityTypes';
import {useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityErrorKey} from '@shared/community';
import {CommunityChips} from '../components/CommunityChips';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityHeader, type CommunityTarget} from '../components/CommunityHeader';
import {CommunityNewButton} from '../components/CommunityNewButton';
import {CommunitySearch} from '../components/CommunitySearch';
import {CommunityState} from '../components/CommunityState';
import {ConversationRow} from '../components/ConversationRow';
import {useCommunityRealtime} from '../hooks/useCommunityRealtime';
import {useForegroundFallbackRefresh} from '../hooks/useForegroundFallbackRefresh';
import {useUnreadByChat} from '../hooks/useUnreadByChat';
import {conversationsStore, refreshConversations} from '../store/conversationsStore';

type Filter = 'all' | 'direct' | 'group' | 'space';
const FILTERS: Filter[] = ['all', 'direct', 'group', 'space'];

type Props = {
  onNavigate: (target: CommunityTarget) => void;
  onOpenChat: (id: string, title: string, type: 'direct' | 'group' | 'space') => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunityChatsScreen({onNavigate, onOpenChat, onOpenProfile, onOpenSubscription}: Props) {
  const {t, i18n} = useTranslation();
  const {colors, spacing} = useTheme();
  const state = useSyncExternalStore(
    cb => conversationsStore.subscribe(() => cb()),
    () => conversationsStore.getState(),
  );
  const unreadByChat = useUnreadByChat();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    conversationsStore.load({force: true});
  }, []);
  // Mise à jour en direct (aperçus, nouvelles conversations) ; repli sans boucle.
  useCommunityRealtime();
  useForegroundFallbackRefresh(refreshConversations);

  // Le Support (type `official`) arrive avec le lot C6.
  const items = useMemo(
    () =>
      (state.data ?? []).filter(
        (c): c is ConversationSummary & {type: 'direct' | 'group' | 'space'} =>
          c.type === 'direct' || c.type === 'group' || c.type === 'space',
      ),
    [state.data],
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(c => {
      if (filter !== 'all' && c.type !== filter) {
        return false;
      }
      return !q || c.title.toLowerCase().includes(q) || (c.lastMessage ?? '').toLowerCase().includes(q);
    });
  }, [items, filter, query]);

  const renderBody = () => {
    if (!state.data) {
      if (state.status === 'error') {
        return (
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(communityErrorKey(state.error))}
            actionLabel={t('common.retry')}
            onAction={() => { conversationsStore.load({force: true}); }}
            testID="community-chats-error"
          />
        );
      }
      return (
        <View style={[styles.view1, {padding: spacing.xl}]} testID="community-chats-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (items.length === 0) {
      return (
        <CommunityState
          title={t('communityApp.home.emptyTitle')}
          message={t('communityApp.home.emptyText')}
          actionLabel={t('communityApp.actions.findMember')}
          onAction={() => onNavigate('find')}
          testID="community-chats-empty"
        />
      );
    }
    return (
      <>
        <View style={styles.view2}>
          <CommunitySearch
            value={query}
            onChangeText={setQuery}
            placeholder={t('communityApp.chats.searchPlaceholder')}
            testID="community-chats-search"
          />
        </View>
        <CommunityChips
          options={FILTERS.map(f => ({id: f, label: t(`communityApp.chats.filters.${f}`)}))}
          value={filter}
          onChange={setFilter}
          accessibilityLabel={t('communityApp.chats.filtersLabel')}
        />
        {visible.length === 0 ? (
          <CommunityState title={t('communityApp.chats.noResults')} testID="community-chats-nomatch" />
        ) : (
          <View style={{gap: spacing.sm}}>
            {visible.map(c => (
              <ConversationRow
                key={c.id}
                conversation={c}
                unread={unreadByChat[c.id] ?? 0}
                locale={i18n.language}
                onPress={() => onOpenChat(c.id, c.title, c.type)}
              />
            ))}
          </View>
        )}
      </>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <View style={styles.view3}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{padding: spacing.lg, paddingBottom: spacing.xxxl * 3, gap: spacing.lg}}
          testID="screen-community-chats">
          <CommunityHeader variant="page" active="chats" onNavigate={onNavigate} />
          {renderBody()}
        </ScrollView>
        <CommunityNewButton onNavigate={onNavigate} />
      </View>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {alignItems: 'center'},
  view2: {flexDirection: 'row'},
  view3: {flex: 1},
});
