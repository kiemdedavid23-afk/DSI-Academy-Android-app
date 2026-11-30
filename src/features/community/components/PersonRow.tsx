import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import type {CommunityPeer} from '../store/communityTypes';
import {MemberAvatar, Text, useTheme} from '@shared/designsystem';
import {initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';

type Props = {
  peer: CommunityPeer;
  subtitle?: string | null;
  onPress?: () => void;
  /** Boutons d'action à droite (Accepter, Refuser, Retirer…). */
  actions?: React.ReactNode;
  testID?: string;
};

/** Ligne de membre : photo (miniature en liste), nom, pseudonyme. */
export function PersonRow({peer, subtitle, onPress, actions, testID}: Props) {
  const {spacing, radii, glass} = useTheme();
  return (
    <View
      testID={testID}
      style={[
        styles.view1,
        {borderColor: glass.border, backgroundColor: glass.bg, borderRadius: radii.lg, padding: spacing.md, gap: spacing.sm},
      ]}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={`${peer.displayName} ${peer.publicPseudonym}`}
        style={[styles.pressable1, {gap: spacing.md}]}>
        <MemberAvatar
          initials={initialsOf(peer.displayName)}
          size="sm"
          src={peer.avatarThumbUrl ?? peer.avatarUrl}
          onImageError={refreshAfterImageError}
        />
        <View style={styles.view2}>
          <Text variant="bodyStrong">{peer.displayName}</Text>
          <Text variant="captionStrong" color="gold">
            {peer.publicPseudonym}
          </Text>
          {subtitle ? (
            <Text variant="bodySmall" color="secondary">
              {subtitle}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {actions ? (
        <View style={[styles.view3, {gap: spacing.sm}]}>
          {actions}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderWidth: 1},
  pressable1: {flexDirection: 'row', alignItems: 'center'},
  view2: {flex: 1, gap: 2},
  view3: {flexDirection: 'row', flexWrap: 'wrap'},
});
