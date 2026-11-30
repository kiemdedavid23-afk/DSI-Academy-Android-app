/**
 * Discussion (reprend site : CommunityChatPage.jsx). Messages du plus ancien au
 * plus récent, messages reçus en direct (WebSocket), saisie de 4 000
 * caractères au plus. Pas de pièces jointes (Service Fichiers non livré) : un
 * message qui n'en contient qu'une s'affiche comme tel.
 */

import React, {useEffect, useMemo, useState, useSyncExternalStore} from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  View,
  StyleSheet,
} from 'react-native';
import type {ChatMessage} from '../store/communityTypes';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityMeStore} from '@shared/store';
import {ChatBackground} from '../components/ChatBackground';
import {CHAT_HEADER_BODY} from '../components/CommunityChatHeader';
import {CommunityBubble} from '../components/CommunityBubble';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityComposer} from '../components/CommunityComposer';
import {CommunityDaySeparator} from '../components/CommunityDaySeparator';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityState} from '../components/CommunityState';
import {formatClock, formatDayLabel, GROUP_WINDOW_MS, sameDay} from '../format';
import {useCommunityRealtime} from '../hooks/useCommunityRealtime';
import {useForegroundFallbackRefresh} from '../hooks/useForegroundFallbackRefresh';
import {useChatTheme} from '../store/chatThemeStore';
import {chatStore} from '../store/chatStore';
import {markConversationRead} from '../store/communityNotificationsStore';

const MAX_LENGTH = 4000;

type Props = {
  conversationId: string;
  isGroup: boolean;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunityChatScreen({
  conversationId,
  isGroup,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t, i18n} = useTranslation();
  const {colors, spacing} = useTheme();
  // L'en-tête est transparent : le contenu commence sous ses capsules.
  const headerSpace = useSafeAreaInsets().top + CHAT_HEADER_BODY;
  const chat = useSyncExternalStore(
    cb => chatStore.subscribe(cb),
    () => chatStore.getState().chats[conversationId],
  );
  const me = useSyncExternalStore(
    cb => communityMeStore.subscribe(() => cb()),
    () => communityMeStore.getState(),
  );
  const myId = me.data?.userId ?? '';
  const {theme} = useChatTheme();
  const [text, setText] = useState('');

  useEffect(() => {
    chatStore.open(conversationId);
  }, [conversationId]);
  // Messages en direct ; la discussion affichée est rattrapée à chaque (ré)ouverture.
  useCommunityRealtime({chatId: conversationId});
  useForegroundFallbackRefresh(() => { chatStore.poll(conversationId); }, chat?.status === 'ready');
  // Les notifications de cette discussion passent en « lues » à l'ouverture.
  useEffect(() => {
    if (chat?.status === 'ready') {
      markConversationRead(conversationId);
    }
  }, [chat?.status, conversationId]);

  // Liste inversée : le plus récent en bas, sans calcul de défilement.
  const data = useMemo(() => [...(chat?.messages ?? [])].reverse(), [chat?.messages]);

  const send = async () => {
    const res = await chatStore.send(conversationId, text, myId);
    if (res.ok) {
      setText('');
    }
  };

  // `data` va du plus récent au plus ancien : le voisin « plus ancien » est à l'index suivant.
  const renderBubble = ({item, index}: {item: ChatMessage; index: number}) => {
    const older = data[index + 1];
    const newer = data[index - 1];
    const sameRun = (a: ChatMessage, b: ChatMessage) =>
      a.authorId === b.authorId &&
      sameDay(new Date(a.createdAt), new Date(b.createdAt)) &&
      Math.abs(a.createdAt - b.createdAt) <= GROUP_WINDOW_MS;
    const dayStart = !older || !sameDay(new Date(older.createdAt), new Date(item.createdAt));
    const mine = item.authorId === myId;
    return (
      <View>
        {dayStart ? (
          <CommunityDaySeparator
            label={formatDayLabel(item.createdAt, i18n.language, {
              today: t('communityApp.chat.today'),
              yesterday: t('communityApp.chat.yesterday'),
            })}
            testID={`community-day-${item.id}`}
          />
        ) : null}
        <CommunityBubble
          mine={mine}
          author={isGroup ? item.author?.displayName : null}
          sender={isGroup ? item.author : null}
          first={!older || !sameRun(older, item)}
          last={!newer || !sameRun(item, newer)}
          withAvatarSlot={isGroup && !mine}
          body={item.kind === 'file' && !item.body ? t('communityApp.chats.fileMessage') : item.body}
          time={formatClock(item.createdAt, i18n.language)}
          testID={`community-message-${item.id}`}
        />
      </View>
    );
  };

  const renderBody = () => {
    if (!chat || chat.status === 'loading') {
      return (
        <View style={[styles.view1, {paddingTop: headerSpace}]} testID="community-chat-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (chat.status === 'denied') {
      return (
        <View style={{paddingTop: headerSpace}}>
          <CommunityState
            alert
            title={t(chat.errorKey ?? 'communityApp.errors.accessDenied')}
            testID="community-chat-denied"
          />
        </View>
      );
    }
    if (chat.status === 'error') {
      return (
        <View style={{paddingTop: headerSpace}}>
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(chat.errorKey ?? 'communityApp.errors.generic')}
            actionLabel={t('common.retry')}
            onAction={() => { chatStore.open(conversationId); }}
            testID="community-chat-error"
          />
        </View>
      );
    }
    return (
      <>
        {data.length === 0 ? (
          <ChatBackground theme={theme} style={[styles.chatBackground1, {padding: spacing.xl, paddingTop: headerSpace}]}>
            <Text variant="bodySmall" testID="community-chat-empty" style={[
              styles.text1,
              {color: colors.onPhotoText, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.onPhotoScrim},
            ]}>
              {t('communityApp.chat.empty')}
            </Text>
          </ChatBackground>
        ) : (
          <ChatBackground theme={theme} style={styles.chatBackground2}>
          <FlatList
            style={styles.flatList1}
            inverted
            data={data}
            keyExtractor={m => m.id}
            renderItem={renderBubble}
            contentContainerStyle={{padding: spacing.md}}
            onEndReachedThreshold={0.3}
            onEndReached={() => { chatStore.loadOlder(conversationId); }}
            ListFooterComponent={
              <View style={{paddingTop: headerSpace}}>
                {chat.hasMore ? (
                  <View style={[styles.view2, {padding: spacing.sm}]}>
                    {chat.loadingOlder ? (
                      <ActivityIndicator color={colors.bluePrimary} />
                    ) : (
                      <CommunityButton
                        label={t('communityApp.chat.older')}
                        onPress={() => { chatStore.loadOlder(conversationId); }}
                      />
                    )}
                  </View>
                ) : null}
              </View>
            }
            testID="community-chat-list"
          />
          </ChatBackground>
        )}
        {chat.noticeKey ? (
          <Text
            variant="bodySmallStrong"
            color="error"
            accessibilityRole="alert"
            style={{paddingHorizontal: spacing.lg, paddingVertical: spacing.xs}}
            testID="community-chat-notice">
            {t(chat.noticeKey)}
          </Text>
        ) : null}
        <CommunityComposer
          value={text}
          onChangeText={setText}
          onSend={() => { send(); }}
          placeholder={t('communityApp.chat.placeholder')}
          maxLength={MAX_LENGTH}
          sending={chat.sending}
          testIDPrefix="community-chat"
        />
      </>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView1}
        // Android en mode bord à bord : la fenêtre ne se redimensionne plus, le clavier recouvrirait la saisie.
        behavior="padding"
        testID="screen-community-chat">
        {renderBody()}
      </KeyboardAvoidingView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  chatBackground1: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  text1: {textAlign: 'center', borderRadius: 16, overflow: 'hidden'},
  chatBackground2: {flex: 1},
  flatList1: {flex: 1},
  view2: {alignItems: 'center'},
  keyboardAvoidingView1: {flex: 1},
});
