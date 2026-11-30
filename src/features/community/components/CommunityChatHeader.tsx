/**
 * En-tête d'une discussion, en capsules flottantes sur le fond du chat : retour (rond),
 * identité (photo, nom, sous-titre) et actions (appel, menu). Transparent : le fond de la
 * discussion passe dessous ; l'écran réserve la place avec `CHAT_HEADER_BODY`.
 * Pour une discussion privée, toucher la capsule d'identité ouvre la fiche du membre.
 * Appel et menu sont posés mais sans action : ils seront branchés ensuite (`onCall`, `onMore`).
 * Le composant ne connaît pas la navigation : il appelle `onBack` et `onOpenMember`.
 */

import React, {useEffect, useSyncExternalStore} from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {conversationsStore} from '../store/conversationsStore';
import {ConversationAvatar} from './ConversationAvatar';

/** Hauteur de l'en-tête sous la barre d'état : marges + capsules. L'écran s'en sert pour ne rien cacher. */
export const CHAT_HEADER_BODY = 72;
const PILL = 52;

type Props = {
  conversationId: string;
  title: string;
  type: 'direct' | 'group' | 'space';
  onBack: () => void;
  onOpenMember: (ref: string) => void;
  onCall?: () => void;
  onMore?: () => void;
};

function Dots({color}: {color: string}) {
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map(i => (
        <View key={i} style={[styles.dot, {backgroundColor: color}]} />
      ))}
    </View>
  );
}

export function CommunityChatHeader({conversationId, title, type, onBack, onOpenMember, onCall, onMore}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, elevation} = useTheme();
  const insets = useSafeAreaInsets();
  const list = useSyncExternalStore(
    cb => conversationsStore.subscribe(() => cb()),
    () => conversationsStore.getState().data,
  );
  // Photo du membre : elle vient de la liste des discussions. Si la discussion n'y est pas encore
  // (juste créée, ou ouverte depuis une notification), on relit la liste.
  const known = list?.find(c => c.id === conversationId);
  useEffect(() => {
    if (!known) {
      conversationsStore.load({force: true});
    }
  }, [known, conversationId]);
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

  const pill = [styles.pill, {backgroundColor: colors.bgSurface, elevation: elevation.card, shadowColor: colors.bgDarkPremium}];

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
      style={[styles.outer, {paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md, gap: spacing.sm}]}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={t('communityApp.actions.back')}
        testID="community-chat-header-back"
        style={[...pill, styles.round]}>
        <Icon name="ChevronLeftIcon" size={24} color={colors.textPrimary} />
      </Pressable>

      {memberRef ? (
        <Pressable
          onPress={() => onOpenMember(memberRef)}
          accessibilityRole="button"
          accessibilityLabel={t('communityApp.chat.viewProfile', {name: title})}
          testID="community-chat-header-identity"
          style={[...pill, styles.identity, {gap: spacing.sm, paddingLeft: spacing.xs, paddingRight: spacing.md}]}>
          {identity}
        </Pressable>
      ) : (
        <View style={[...pill, styles.identity, {gap: spacing.sm, paddingLeft: spacing.xs, paddingRight: spacing.md}]}>
          {identity}
        </View>
      )}

      <View style={[...pill, styles.actions]}>
        <Pressable
          onPress={onCall}
          accessibilityRole="button"
          accessibilityLabel={t('communityApp.actions.call')}
          testID="community-chat-header-call"
          style={styles.action}>
          <Icon name="PhoneIcon" size={22} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          onPress={onMore}
          accessibilityRole="button"
          accessibilityLabel={t('communityApp.member.more')}
          testID="community-chat-header-more"
          style={styles.action}>
          <Dots color={colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingBottom: 8, pointerEvents: 'box-none'},
  pill: {height: PILL, borderRadius: PILL / 2, shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: {width: 0, height: 2}},
  round: {width: PILL, alignItems: 'center', justifyContent: 'center'},
  identity: {flex: 1, flexDirection: 'row', alignItems: 'center'},
  names: {flex: 1},
  actions: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4},
  action: {width: 44, height: PILL, alignItems: 'center', justifyContent: 'center'},
  dots: {gap: 3.5, alignItems: 'center'},
  dot: {width: 4, height: 4, borderRadius: 2},
});
