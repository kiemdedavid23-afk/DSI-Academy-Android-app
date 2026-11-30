/**
 * Une discussion dans une liste (site : ConversationRow.jsx) : avatar, titre,
 * étiquette dorée (Groupe, Espace ou @pseudo), aperçu, heure et pastille de non-lus.
 */

import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import type {ConversationSummary} from '../store/communityTypes';
import {MemberAvatar, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';
import {formatListTime} from '../format';

type Props = {
  conversation: ConversationSummary;
  unread: number;
  locale: string;
  onPress: () => void;
};

export function ConversationRow({conversation: c, unread, locale, onPress}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const typeLabel =
    c.type === 'group'
      ? t('communityApp.chats.typeGroup')
      : c.type === 'space'
        ? t('communityApp.chats.typeSpace')
        : c.type === 'official'
          ? t('communityApp.chats.typeOfficial')
          : c.peer?.pseudonym
          ? `@${c.peer.pseudonym}`
          : '';
  const preview =
    c.lastMessage ??
    (c.lastMessageAt !== null ? t('communityApp.chats.fileMessage') : t('communityApp.chats.noMessage'));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${c.title}. ${preview}`}
      testID={`community-chat-row-${c.id}`}
      style={[
        styles.pressable1,
        {gap: spacing.md, padding: spacing.md, borderRadius: radii.lg, borderColor: glass.border, backgroundColor: glass.bg},
      ]}>
      <MemberAvatar
        initials={initialsOf(c.title)}
        size="sm"
        src={c.peer?.avatarThumbUrl ?? c.peer?.avatarUrl ?? null}
        onImageError={refreshAfterImageError}
      />
      <View style={styles.view1}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {c.title}
        </Text>
        {typeLabel ? (
          <Text variant="captionStrong" color="gold" numberOfLines={1}>
            {typeLabel}
          </Text>
        ) : null}
        <Text variant="bodySmall" color="secondary" numberOfLines={1}>
          {preview}
        </Text>
      </View>
      <View style={[styles.view2, {gap: spacing.xs}]}>
        <Text variant="caption" color="muted">
          {formatListTime(c.lastMessageAt, locale)}
        </Text>
        {unread > 0 ? (
          <View
            accessibilityLabel={t('communityApp.notifications.unread')}
            style={[
              styles.view3,
              {paddingHorizontal: spacing.xs, borderRadius: radii.pill, backgroundColor: colors.goldPrestige},
            ]}>
            <Text variant="captionStrong" style={{color: colors.bgDarkPremium}}>
              {unread > 9 ? '9+' : unread}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable1: {flexDirection: 'row', alignItems: 'center', borderWidth: 1},
  view1: {flex: 1, gap: 2},
  view2: {alignSelf: 'flex-start', alignItems: 'flex-end'},
  view3: {minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center'},
});
