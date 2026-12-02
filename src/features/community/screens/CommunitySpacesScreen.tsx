/**
 * Espaces (reprend site : CommunitySpacesPage.jsx) : recherche (300 ms) en pilule
 * et bouton Créer, cartes à images avec rejoindre / quitter. Le propriétaire voit
 * un badge à la place du bouton : il ne peut pas quitter son espace.
 */

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, ImageBackground, Pressable, ScrollView, View, StyleSheet} from 'react-native';
import type {SpaceSummary} from '../store/communityTypes';
import {Scrim, Text, useTheme, withAlpha} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityMeStore} from '@shared/store';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityHeader, type CommunityTarget} from '../components/CommunityHeader';
import {CommunitySearch} from '../components/CommunitySearch';
import {CommunityState} from '../components/CommunityState';
import {spaceImageFor} from '../spaceImages';
import {joinSpaceAction, leaveSpaceAction} from '../store/spaceActions';
import {spacesStore} from '../store/spacesStore';

const SEARCH_DELAY_MS = 300;

type Props = {
  onNavigate: (target: CommunityTarget) => void;
  onOpenSpace: (id: string) => void;
  onCreateSpace: () => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunitySpacesScreen({
  onNavigate,
  onOpenSpace,
  onCreateSpace,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const state = useSyncExternalStore(
    cb => spacesStore.subscribe(cb),
    () => spacesStore.getState(),
  );
  const me = useSyncExternalStore(
    cb => communityMeStore.subscribe(() => cb()),
    () => communityMeStore.getState(),
  );
  const myId = me.data?.userId ?? '';
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackKey, setFeedbackKey] = useState('');

  useEffect(() => {
    const timer = setTimeout(
      () => { spacesStore.load(query); },
      query.trim() ? SEARCH_DELAY_MS : 0,
    );
    return () => clearTimeout(timer);
  }, [query]);

  const toggle = async (space: SpaceSummary) => {
    if (busyId) {
      return;
    }
    setBusyId(space.id);
    setFeedbackKey('');
    const res = space.joined
      ? await leaveSpaceAction(space.id)
      : await joinSpaceAction(space.id);
    setBusyId(null);
    if (!res.ok) {
      setFeedbackKey(res.errorKey);
    }
  };

  const items = state.data ?? [];

  const renderBody = () => {
    if (!state.data) {
      if (state.status === 'error' && state.error) {
        return (
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(state.error)}
            actionLabel={t('common.retry')}
            onAction={() => { spacesStore.load(query); }}
            testID="community-spaces-error"
          />
        );
      }
      return (
        <View style={[styles.view1, {padding: spacing.xl}]} testID="community-spaces-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (items.length === 0) {
      return state.query ? (
        <CommunityState title={t('communityApp.spaces.noResults')} testID="community-spaces-nomatch" />
      ) : (
        <CommunityState
          title={t('communityApp.spaces.emptyTitle')}
          message={t('communityApp.spaces.emptyText')}
          actionLabel={t('communityApp.spaces.create')}
          onAction={onCreateSpace}
          testID="community-spaces-empty"
        />
      );
    }
    return (
      <View style={{gap: spacing.md}}>
        {items.map(space => {
          const mine = space.ownerId !== '' && space.ownerId === myId;
          return (
            <ImageBackground
              key={space.id}
              source={spaceImageFor(space.id)}
              style={[
                styles.imageBackground1,
                {gap: spacing.sm, padding: spacing.md, borderRadius: radii.lg, borderColor: colors.goldBorder, backgroundColor: colors.bgDarkPremium},
              ]}
              testID={`community-space-card-${space.id}`}>
              <Scrim from={0.15} to={0.92} />
              <Pressable
                onPress={() => onOpenSpace(space.id)}
                accessibilityRole="button"
                accessibilityLabel={space.name}
                style={{gap: spacing.xs}}>
                <Text variant="cardTitle" color="onDark">
                  {space.name}
                </Text>
                {space.description ? (
                  <Text variant="bodySmall" color="onDark" numberOfLines={2} style={styles.text1}>
                    {space.description}
                  </Text>
                ) : null}
                <Text variant="caption" color="onDark" style={styles.text1}>
                  {t(
                    space.memberCount === 1
                      ? 'communityApp.home.memberOne'
                      : 'communityApp.home.memberMany',
                    {count: space.memberCount},
                  )}
                </Text>
              </Pressable>
              {mine ? (
                <View
                  style={[
                    styles.view2,
                    {paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.pill, borderColor: colors.goldBorder, backgroundColor: withAlpha(colors.bgDarkPremium, 0.6)},
                  ]}>
                  <Text variant="captionStrong" color="gold">
                    {t('communityApp.spaces.owner')}
                  </Text>
                </View>
              ) : (
                <View style={styles.view3}>
                  <CommunityButton
                    variant={space.joined ? 'default' : 'primary'}
                    label={space.joined ? t('communityApp.spaces.leave') : t('communityApp.spaces.join')}
                    onPress={() => { toggle(space); }}
                    disabled={busyId !== null}
                    testID={`community-space-toggle-${space.id}`}
                  />
                </View>
              )}
            </ImageBackground>
          );
        })}
      </View>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <View style={styles.root}>
        <CommunityHeader active="spaces" onNavigate={onNavigate} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{padding: spacing.lg, gap: spacing.lg}}
          testID="screen-community-spaces">
          <View style={[styles.view4, {gap: spacing.sm}]}>
            <CommunitySearch
              value={query}
              onChangeText={setQuery}
              placeholder={t('communityApp.spaces.searchPlaceholder')}
              testID="community-spaces-search"
            />
            <CommunityButton
              variant="primary"
              icon="PlusIcon"
              label={t('communityApp.spaces.create')}
              onPress={onCreateSpace}
              testID="community-spaces-create"
            />
          </View>
          {feedbackKey ? (
            <Text variant="bodySmallStrong" color="error" accessibilityRole="alert">
              {t(feedbackKey)}
            </Text>
          ) : null}
          {renderBody()}
        </ScrollView>
      </View>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  view1: {alignItems: 'center'},
  imageBackground1: {
    minHeight: 190,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderWidth: 1,
  },
  text1: {opacity: 0.85},
  view2: {alignSelf: 'flex-start', borderWidth: 1},
  view3: {flexDirection: 'row'},
  view4: {flexDirection: 'row', flexWrap: 'wrap'},
});
