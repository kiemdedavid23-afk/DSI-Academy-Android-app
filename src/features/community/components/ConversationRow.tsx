/**
 * Une discussion dans une liste : ligne à plat (sans carte ni bordure), avatar à gauche,
 * titre et date sur la première ligne, aperçu et pastille de non-lus sur la seconde.
 *
 * Deux dispositions :
 * - discussion d'un membre (privée) : avatar = photo du membre, aperçu = le message seul ;
 * - discussion d'un groupe ou d'un espace : avatar = emblème du groupe / visuel de l'espace,
 *   aperçu précédé du nom de l'auteur du dernier message (« Nom : message »).
 */

import React from 'react';
import {Image, Pressable, View, StyleSheet} from 'react-native';
import type {ConversationSummary} from '../store/communityTypes';
import {MemberAvatar, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';
import {spaceImageFor} from '../spaceImages';
import {formatListTime} from '../format';

type Props = {
  conversation: ConversationSummary;
  unread: number;
  locale: string;
  onPress: () => void;
};

const AVATAR = 44;

function ConversationAvatar({conversation: c}: {conversation: ConversationSummary}) {
  const {colors} = useTheme();
  if (c.type === 'space') {
    return (
      <Image
        source={spaceImageFor(c.spaceId ?? c.id)}
        accessibilityIgnoresInvertColors
        style={[styles.spaceAvatar, {borderColor: colors.memberCardAvatarBorder, backgroundColor: colors.bgDarkPremium}]}
      />
    );
  }
  return (
    <MemberAvatar
      initials={initialsOf(c.title)}
      size="sm"
      src={c.type === 'direct' ? c.peer?.avatarThumbUrl ?? c.peer?.avatarUrl ?? null : null}
      onImageError={refreshAfterImageError}
    />
  );
}

export function ConversationRow({conversation: c, unread, locale, onPress}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();

  const body =
    c.lastMessage ??
    (c.lastMessageAt !== null ? t('communityApp.chats.fileMessage') : t('communityApp.chats.noMessage'));
  // Groupes et espaces : on dit qui a écrit en dernier. Discussion privée : le message seul.
  const isCollective = c.type === 'group' || c.type === 'space';
  const author = c.lastMessageMine ? t('communityApp.chats.you') : c.lastMessageAuthor ?? null;
  const preview = isCollective && author && c.lastMessageAt !== null ? `${author} : ${body}` : body;
  const hasUnread = unread > 0;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${c.title}. ${preview}`}
      testID={`community-chat-row-${c.id}`}
      style={({pressed}) => [
        styles.row,
        {
          gap: spacing.md,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.sm,
          borderRadius: radii.md,
          backgroundColor: pressed ? colors.bgSurfaceAlt : 'transparent',
        },
      ]}>
      <ConversationAvatar conversation={c} />
      <View style={styles.content}>
        <View style={[styles.line, {gap: spacing.sm}]}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.grow}>
            {c.title}
          </Text>
          <Text variant="caption" color={hasUnread ? 'gold' : 'muted'}>
            {formatListTime(c.lastMessageAt, locale)}
          </Text>
        </View>
        <View style={[styles.line, {gap: spacing.sm}]}>
          <Text variant="bodySmall" color="secondary" numberOfLines={1} style={styles.grow}>
            {preview}
          </Text>
          {hasUnread ? (
            <View
              accessibilityLabel={t('communityApp.notifications.unread')}
              style={[
                styles.badge,
                {paddingHorizontal: spacing.xs, borderRadius: radii.pill, backgroundColor: colors.goldPrestige},
              ]}>
              <Text variant="captionStrong" style={{color: colors.bgDarkPremium}}>
                {unread > 9 ? '9+' : unread}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center'},
  content: {flex: 1, gap: 2},
  line: {flexDirection: 'row', alignItems: 'center'},
  grow: {flex: 1},
  spaceAvatar: {width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 2},
  badge: {minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center'},
});
