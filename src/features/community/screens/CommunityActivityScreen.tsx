/**
 * Fil d'activité global (rapport §11.7). La phrase est fabriquée ici à partir
 * du type et de l'acteur : le texte français du serveur n'est jamais affiché.
 * Tirer vers le bas relit le fil.
 */

import React, {useEffect, useSyncExternalStore} from 'react';
import {ActivityIndicator, RefreshControl, ScrollView, View, StyleSheet} from 'react-native';
import {MemberAvatar, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {initialsOf} from '@shared/community';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityState} from '../components/CommunityState';
import {formatListTime} from '../format';
import {activityStore} from '../store/activityStore';

type Props = {
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunityActivityScreen({onOpenProfile, onOpenSubscription}: Props) {
  const {t, i18n} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const state = useSyncExternalStore(
    cb => activityStore.subscribe(() => cb()),
    () => activityStore.getState(),
  );

  useEffect(() => {
    activityStore.load({force: true});
  }, []);

  const renderBody = () => {
    if (!state.data) {
      if (state.status === 'error' && state.error) {
        return (
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(state.error)}
            actionLabel={t('common.retry')}
            onAction={() => { activityStore.load({force: true}); }}
            testID="community-activity-error"
          />
        );
      }
      return (
        <View style={[styles.view1, {padding: spacing.xl}]} testID="community-activity-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (state.data.length === 0) {
      return (
        <CommunityState
          title={t('communityApp.activity.emptyTitle')}
          message={t('communityApp.activity.emptyText')}
          testID="community-activity-empty"
        />
      );
    }
    return (
      <View style={{gap: spacing.sm}}>
        {state.data.map(event => {
          const who =
            event.actorDisplayName ||
            event.actorPseudonym ||
            t('communityApp.activity.someone');
          return (
            <View
              key={event.id}
              testID={`community-activity-${event.id}`}
              style={[
                styles.view2,
                {gap: spacing.md, padding: spacing.md, borderRadius: radii.lg, borderColor: glass.border, backgroundColor: glass.bg},
              ]}>
              <MemberAvatar initials={initialsOf(who)} size="sm" src={null} />
              <View style={styles.view3}>
                <Text variant="bodySmallStrong">
                  {t(
                    event.type === 'space.created'
                      ? 'communityApp.activity.created'
                      : 'communityApp.activity.joined',
                    {name: who},
                  )}
                </Text>
                <Text variant="caption" color="muted">
                  {formatListTime(event.createdAt, i18n.language)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        contentContainerStyle={{padding: spacing.lg, gap: spacing.md}}
        refreshControl={
          <RefreshControl
            refreshing={state.status === 'loading' && state.data !== null}
            onRefresh={() => { activityStore.load({force: true}); }}
          />
        }
        testID="screen-community-activity">
        {renderBody()}
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {alignItems: 'center'},
  view2: {flexDirection: 'row', alignItems: 'center', borderWidth: 1},
  view3: {flex: 1, gap: 2},
});
