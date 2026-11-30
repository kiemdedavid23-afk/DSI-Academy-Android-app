/**
 * Détail d'un espace (reprend site : CommunitySpacePage.jsx) : rejoindre,
 * quitter (sauf propriétaire), ouvrir la discussion pour y écrire. Espace privé
 * non rejoint : message dédié ; espace inconnu : message dédié.
 */

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, ImageBackground, ScrollView, View, StyleSheet} from 'react-native';
import {Scrim, Text, useTheme, withAlpha} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityMeStore} from '@shared/store';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityState} from '../components/CommunityState';
import {spaceImageFor} from '../spaceImages';
import {joinSpaceAction, leaveSpaceAction} from '../store/spaceActions';
import {spaceStore} from '../store/spaceStore';

type Props = {
  spaceId: string;
  onOpenChat: (conversationId: string, title: string) => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunitySpaceScreen({
  spaceId,
  onOpenChat,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const entry = useSyncExternalStore(
    cb => spaceStore.subscribe(cb),
    () => spaceStore.getState().spaces[spaceId],
  );
  const me = useSyncExternalStore(
    cb => communityMeStore.subscribe(() => cb()),
    () => communityMeStore.getState(),
  );
  const myId = me.data?.userId ?? '';
  const [busy, setBusy] = useState(false);
  const [feedbackKey, setFeedbackKey] = useState('');
  const [infoKey, setInfoKey] = useState('');

  useEffect(() => {
    spaceStore.open(spaceId);
  }, [spaceId]);

  const renderBody = () => {
    if (!entry || entry.status === 'loading') {
      return (
        <View style={[styles.view1, {padding: spacing.xl}]} testID="community-space-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (entry.status === 'notFound') {
      return (
        <CommunityState title={t('communityApp.spaces.notFound')} testID="community-space-notfound" />
      );
    }
    if (entry.status === 'private') {
      return (
        <CommunityState title={t('communityApp.spaces.private')} testID="community-space-private" />
      );
    }
    if (entry.status === 'error' || !entry.space) {
      return (
        <CommunityState
          alert
          title={t('communityApp.errors.title')}
          message={t(entry.errorKey ?? 'communityApp.errors.generic')}
          actionLabel={t('common.retry')}
          onAction={() => { spaceStore.open(spaceId); }}
          testID="community-space-error"
        />
      );
    }
    const space = entry.space;
    const mine = space.ownerId !== '' && space.ownerId === myId;

    const toggle = async () => {
      if (busy) {
        return;
      }
      setBusy(true);
      setFeedbackKey('');
      setInfoKey('');
      const wasJoined = space.joined;
      const res = wasJoined ? await leaveSpaceAction(space.id) : await joinSpaceAction(space.id);
      setBusy(false);
      if (!res.ok) {
        setFeedbackKey(res.errorKey);
        return;
      }
      if (!wasJoined) {
        setInfoKey('communityApp.spaces.joinedInfo');
      }
    };

    return (
      <View style={{gap: spacing.md}}>
        <ImageBackground
          source={spaceImageFor(space.id)}
          style={[
            styles.imageBackground1,
            {borderColor: colors.goldBorder, backgroundColor: colors.bgDarkPremium},
          ]}>
          <Scrim from={0.2} to={0.92} />
          <View style={{padding: spacing.lg, gap: spacing.xs}}>
            {mine ? (
              <View
                style={[
                  styles.view2,
                  {paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radii.pill, borderColor: colors.goldBorder, backgroundColor: withAlpha(colors.bgDarkPremium, 0.6)},
                ]}>
                <Text variant="captionStrong" color="gold">
                  {t('communityApp.spaces.youOwn')}
                </Text>
              </View>
            ) : null}
            <Text variant="greeting" color="onDark" accessibilityRole="header">
              {space.name}
            </Text>
            <Text variant="bodySmall" color="onDark" style={styles.text1}>
              {t(
                space.memberCount === 1
                  ? 'communityApp.home.memberOne'
                  : 'communityApp.home.memberMany',
                {count: space.memberCount},
              )}
            </Text>
          </View>
        </ImageBackground>

        {space.description ? (
          <Text variant="bodyMedium" color="secondary">
            {space.description}
          </Text>
        ) : null}

        <View style={{gap: spacing.sm}}>
          {space.joined && space.conversationId ? (
            <View style={styles.view3}>
              <CommunityButton
                variant="primary"
                label={t('communityApp.spaces.openChat')}
                onPress={() => onOpenChat(space.conversationId as string, space.name)}
                testID="community-space-open-chat"
              />
            </View>
          ) : (
            <Text variant="bodySmall" color="secondary">
              {t('communityApp.spaces.joinToWrite')}
            </Text>
          )}
          {mine ? (
            <Text variant="bodySmall" color="secondary">
              {t('communityApp.spaces.ownerCannotLeave')}
            </Text>
          ) : (
            <View style={styles.view3}>
              <CommunityButton
                variant={space.joined ? 'default' : 'primary'}
                label={space.joined ? t('communityApp.spaces.leave') : t('communityApp.spaces.join')}
                onPress={() => { toggle(); }}
                disabled={busy}
                testID="community-space-toggle"
              />
            </View>
          )}
        </View>

        {infoKey ? (
          <Text variant="bodySmall" color="secondary" accessibilityRole="alert">
            {t(infoKey)}
          </Text>
        ) : null}
        {feedbackKey ? (
          <Text variant="bodySmallStrong" color="error" accessibilityRole="alert">
            {t(feedbackKey)}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        contentContainerStyle={{padding: spacing.lg, gap: spacing.md}}
        testID="screen-community-space">
        {renderBody()}
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {alignItems: 'center'},
  imageBackground1: {
    minHeight: 190,
    justifyContent: 'flex-end',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
  },
  view2: {alignSelf: 'flex-start', borderWidth: 1},
  text1: {opacity: 0.85},
  view3: {flexDirection: 'row'},
});
