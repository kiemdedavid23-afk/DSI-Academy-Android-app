/**
 * En-tête d'une discussion : retour, avatar, nom et sous-titre (type de discussion).
 * Pour une discussion privée, toucher l'en-tête ouvre la fiche du membre.
 * Le composant ne connaît pas la navigation : il appelle `onBack` et `onOpenMember`.
 */

import React, {useSyncExternalStore} from 'react';
import {Platform, Pressable, View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon, Text, touch, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {conversationsStore} from '../store/conversationsStore';
import {ConversationAvatar} from './ConversationAvatar';

type Props = {
  conversationId: string;
  title: string;
  type: 'direct' | 'group' | 'space';
  onBack: () => void;
  onOpenMember: (ref: string) => void;
};

export function CommunityChatHeader({conversationId, title, type, onBack, onOpenMember}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, elevation} = useTheme();
  const insets = useSafeAreaInsets();
  const list = useSyncExternalStore(
    cb => conversationsStore.subscribe(() => cb()),
    () => conversationsStore.getState().data,
  );
  // La liste peut ne pas être chargée (ouverture depuis une notification) : repli sur les initiales.
  const known = list?.find(c => c.id === conversationId);
  const conversation = known ?? {id: conversationId, type, title, spaceId: null, peer: null};
  const peer = conversation.peer;
  const memberRef = type === 'direct' && peer ? peer.pseudonym || peer.userId : null;
  const subtitle =
    type === 'group'
      ? t('communityApp.chats.typeGroup')
      : type === 'space'
        ? t('communityApp.chats.typeSpace')
        : peer?.pseudonym
          ? `@${peer.pseudonym}`
          : null;

  const identity = (
    <>
      <ConversationAvatar conversation={conversation} />
      <View style={styles.names}>
        <Text variant="bodyStrong" numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color={type === 'direct' ? 'muted' : 'gold'} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </>
  );

  return (
    <View
      testID="community-chat-header"
      style={[
        styles.outer,
        {
          paddingTop: insets.top,
          backgroundColor: colors.bgSurface,
          borderBottomColor: colors.borderLight,
          ...Platform.select({
            android: {elevation: elevation.small},
            default: {},
          }),
        },
      ]}>
      <View style={[styles.row, {gap: spacing.xs, paddingRight: spacing.md}]}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('communityApp.actions.back')}
          testID="community-chat-header-back"
          hitSlop={8}
          style={styles.back}>
          <Icon name="ChevronLeftIcon" size={24} color={colors.textPrimary} />
        </Pressable>
        {memberRef ? (
          <Pressable
            onPress={() => onOpenMember(memberRef)}
            accessibilityRole="button"
            accessibilityLabel={t('communityApp.chat.viewProfile', {name: title})}
            testID="community-chat-header-identity"
            style={[styles.identity, {gap: spacing.md}]}>
            {identity}
          </Pressable>
        ) : (
          <View style={[styles.identity, {gap: spacing.md}]}>{identity}</View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {borderBottomWidth: StyleSheet.hairlineWidth},
  row: {flexDirection: 'row', alignItems: 'center', minHeight: 60},
  back: {width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center'},
  identity: {flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 8},
  names: {flex: 1},
});
