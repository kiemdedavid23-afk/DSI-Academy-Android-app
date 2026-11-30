/**
 * Accueil de la Communauté (site : CommunityHomePage.jsx) : bandeau illustré,
 * onglets, « Espaces à rejoindre » (cartes à images), « Récentes » (4 discussions)
 * et bouton flottant « Nouvelle ». Les autres entrées sont dans le menu du bandeau.
 */

import React, {useEffect, useMemo, useSyncExternalStore} from 'react';
import {ActivityIndicator, ImageBackground, Pressable, ScrollView, View} from 'react-native';
import type {ConversationSummary} from '../store/communityTypes';
import {EmptyState, ErrorState, Icon, Scrim, Text, touch, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityErrorKey} from '@shared/community';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityHeader, type CommunityTarget} from '../components/CommunityHeader';
import {CommunitySheet} from '../components/CommunitySheet';
import {ConversationRow} from '../components/ConversationRow';
import {useCommunityRealtime} from '../hooks/useCommunityRealtime';
import {useForegroundFallbackRefresh} from '../hooks/useForegroundFallbackRefresh';
import {spaceImageFor} from '../spaceImages';
import {
  communityNotificationsStore,
  refreshNotifications,
  unreadOf,
} from '../store/communityNotificationsStore';
import {conversationsStore, refreshConversations} from '../store/conversationsStore';
import {spacesStore} from '../store/spacesStore';

type Props = {
  onNavigate: (target: CommunityTarget) => void;
  onOpenChat: (id: string, title: string, type: 'direct' | 'group' | 'space') => void;
  onOpenSpace: (id: string) => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

const RECENT_COUNT = 4;
const SPACES_COUNT = 3;
const CARD_SIZE = 150;

/** Repli sans direct : une relecture au retour au premier plan (jamais de boucle). */
function refreshHome(): void {
  refreshConversations();
  refreshNotifications();
}

export function CommunityHomeScreen({
  onNavigate,
  onOpenChat,
  onOpenSpace,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t, i18n} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const [newOpen, setNewOpen] = React.useState(false);
  const chats = useSyncExternalStore(
    cb => conversationsStore.subscribe(() => cb()),
    () => conversationsStore.getState(),
  );
  const spaces = useSyncExternalStore(
    cb => spacesStore.subscribe(() => cb()),
    () => spacesStore.getState(),
  );
  const notifications = useSyncExternalStore(
    cb => communityNotificationsStore.subscribe(() => cb()),
    () => communityNotificationsStore.getState(),
  );

  useEffect(() => {
    void conversationsStore.load();
    void spacesStore.load();
    void communityNotificationsStore.load();
  }, []);
  useCommunityRealtime();
  useForegroundFallbackRefresh(refreshHome);

  const recent = useMemo(
    () =>
      (chats.data ?? [])
        .filter(
          (c): c is ConversationSummary & {type: 'direct' | 'group' | 'space'} =>
            c.type === 'direct' || c.type === 'group' || c.type === 'space',
        )
        .slice(0, RECENT_COUNT),
    [chats.data],
  );
  const toJoin = useMemo(
    () => (spaces.data ?? []).filter(s => !s.joined).slice(0, SPACES_COUNT),
    [spaces.data],
  );
  const unreadByChat = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of unreadOf(notifications.data)) {
      if (n.type === 'message.created') {
        counts[n.payload.conversationId] = (counts[n.payload.conversationId] ?? 0) + 1;
      }
    }
    return counts;
  }, [notifications.data]);

  const sectionHead = (title: string, onSeeAll: () => void, testID: string) => (
    <View style={{flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between'}}>
      <Text variant="subtitle" accessibilityRole="header">
        {title}
      </Text>
      <Pressable
        onPress={onSeeAll}
        accessibilityRole="button"
        hitSlop={spacing.md}
        testID={testID}>
        <Text variant="bodySmallStrong" color="gold">
          {t('communityApp.home.seeAll')}
        </Text>
      </Pressable>
    </View>
  );

  const renderRecent = () => {
    if (!chats.data) {
      if (chats.status === 'error') {
        return (
          <ErrorState
            message={t(communityErrorKey(chats.error))}
            retryLabel={t('common.retry')}
            onRetry={() => void conversationsStore.load({force: true})}
            testID="community-home-error"
          />
        );
      }
      return (
        <View style={{padding: spacing.xl, alignItems: 'center'}} testID="community-home-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (recent.length === 0) {
      return (
        <EmptyState
          title={t('communityApp.home.emptyTitle')}
          message={t('communityApp.home.emptyText')}
          actionLabel={t('communityApp.actions.findMember')}
          onAction={() => onNavigate('find')}
          testID="community-home-empty"
        />
      );
    }
    return (
      <View style={{gap: spacing.sm}}>
        {recent.map(c => (
          <ConversationRow
            key={c.id}
            conversation={c}
            unread={unreadByChat[c.id] ?? 0}
            locale={i18n.language}
            onPress={() => onOpenChat(c.id, c.title, c.type)}
          />
        ))}
      </View>
    );
  };

  const closeThen = (target: CommunityTarget) => () => {
    setNewOpen(false);
    onNavigate(target);
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <View style={{flex: 1}}>
        <ScrollView
          contentContainerStyle={{padding: spacing.lg, paddingBottom: spacing.xxxl * 3, gap: spacing.lg}}
          testID="screen-community-home">
          <CommunityHeader variant="home" active="chats" onNavigate={onNavigate} />

          {toJoin.length > 0 ? (
            <View style={{gap: spacing.sm}}>
              {sectionHead(t('communityApp.home.spacesToJoin'), () => onNavigate('spaces'), 'community-home-spaces-all')}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{marginHorizontal: -spacing.lg}}
                contentContainerStyle={{paddingHorizontal: spacing.lg, gap: spacing.md}}>
                {toJoin.map(space => (
                  <Pressable
                    key={space.id}
                    onPress={() => onOpenSpace(space.id)}
                    accessibilityRole="button"
                    accessibilityLabel={space.name}
                    testID={`community-home-space-${space.id}`}>
                    <ImageBackground
                      source={spaceImageFor(space.id)}
                      style={{
                        width: CARD_SIZE,
                        height: CARD_SIZE,
                        justifyContent: 'flex-end',
                        padding: spacing.md,
                        overflow: 'hidden',
                        borderRadius: radii.lg,
                        borderWidth: 1,
                        borderColor: colors.goldBorder,
                        backgroundColor: colors.bgDarkPremium,
                      }}>
                      <Scrim from={0.1} to={0.88} />
                      <Text variant="cardTitle" color="onDark" numberOfLines={2}>
                        {space.name}
                      </Text>
                      <Text variant="caption" color="onDark" style={{opacity: 0.85}}>
                        {t(
                          space.memberCount === 1
                            ? 'communityApp.home.memberOne'
                            : 'communityApp.home.memberMany',
                          {count: space.memberCount},
                        )}
                      </Text>
                    </ImageBackground>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View style={{gap: spacing.sm}}>
            {sectionHead(t('communityApp.home.recent'), () => onNavigate('chats'), 'community-home-chats-all')}
            {renderRecent()}
          </View>
        </ScrollView>

        <Pressable
          onPress={() => setNewOpen(true)}
          accessibilityRole="button"
          testID="community-home-new"
          style={{
            position: 'absolute',
            right: spacing.lg,
            bottom: spacing.lg,
            minHeight: touch.min + spacing.xs,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.xl,
            borderRadius: radii.pill,
            borderWidth: 1,
            borderColor: colors.goldBorder,
            backgroundColor: colors.bgDarkPremium,
            shadowColor: glass.shadowColor,
            shadowOpacity: 0.3,
            shadowRadius: 12,
            shadowOffset: {width: 0, height: 8},
            elevation: 8,
          }}>
          <Icon name="PlusIcon" size={20} color={colors.goldPrestige} />
          <Text variant="bodyStrong" color="gold">
            {t('communityApp.actions.new')}
          </Text>
        </Pressable>
      </View>

      <CommunitySheet
        visible={newOpen}
        title={t('communityApp.newMenu.title')}
        onClose={() => setNewOpen(false)}
        testID="community-new-menu"
        items={[
          {id: 'write', label: t('communityApp.newMenu.writeContact'), icon: 'UserIcon', onPress: closeThen('contacts')},
          {id: 'group', label: t('communityApp.newMenu.newGroup'), icon: 'PlusIcon', onPress: closeThen('newGroup')},
          {id: 'find', label: t('communityApp.newMenu.findMember'), icon: 'SearchIcon', onPress: closeThen('find')},
        ]}
      />
    </CommunityGate>
  );
}
