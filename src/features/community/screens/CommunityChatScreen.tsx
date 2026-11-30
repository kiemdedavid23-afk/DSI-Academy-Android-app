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
  Platform,
  View,
} from 'react-native';
import type {ChatMessage} from '../store/communityTypes';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityMeStore} from '@shared/store';
import {ChatBackground} from '../components/ChatBackground';
import {CommunityBubble} from '../components/CommunityBubble';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityComposer} from '../components/CommunityComposer';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityState} from '../components/CommunityState';
import {formatClock} from '../format';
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
    void chatStore.open(conversationId);
  }, [conversationId]);
  // Messages en direct ; la discussion affichée est rattrapée à chaque (ré)ouverture.
  useCommunityRealtime({chatId: conversationId});
  useForegroundFallbackRefresh(() => void chatStore.poll(conversationId), chat?.status === 'ready');
  // Les notifications de cette discussion passent en « lues » à l'ouverture.
  useEffect(() => {
    if (chat?.status === 'ready') {
      void markConversationRead(conversationId);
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

  const renderBubble = ({item}: {item: ChatMessage}) => (
    <CommunityBubble
      mine={item.authorId === myId}
      author={isGroup ? item.author?.displayName : null}
      body={item.kind === 'file' && !item.body ? t('communityApp.chats.fileMessage') : item.body}
      time={formatClock(item.createdAt, i18n.language)}
      testID={`community-message-${item.id}`}
    />
  );

  const renderBody = () => {
    if (!chat || chat.status === 'loading') {
      return (
        <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}} testID="community-chat-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (chat.status === 'denied') {
      return (
        <CommunityState
          alert
          title={t(chat.errorKey ?? 'communityApp.errors.accessDenied')}
          testID="community-chat-denied"
        />
      );
    }
    if (chat.status === 'error') {
      return (
        <CommunityState
          alert
          title={t('communityApp.errors.title')}
          message={t(chat.errorKey ?? 'communityApp.errors.generic')}
          actionLabel={t('common.retry')}
          onAction={() => void chatStore.open(conversationId)}
          testID="community-chat-error"
        />
      );
    }
    return (
      <>
        {data.length === 0 ? (
          <ChatBackground theme={theme} style={{flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl}}>
            <Text variant="bodySmall" testID="community-chat-empty" style={{color: colors.onPhotoText, textAlign: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 16, backgroundColor: colors.onPhotoScrim, overflow: 'hidden'}}>
              {t('communityApp.chat.empty')}
            </Text>
          </ChatBackground>
        ) : (
          <ChatBackground theme={theme} style={{flex: 1}}>
          <FlatList
            style={{flex: 1}}
            inverted
            data={data}
            keyExtractor={m => m.id}
            renderItem={renderBubble}
            contentContainerStyle={{padding: spacing.md}}
            onEndReachedThreshold={0.3}
            onEndReached={() => void chatStore.loadOlder(conversationId)}
            ListFooterComponent={
              chat.hasMore ? (
                <View style={{alignItems: 'center', padding: spacing.sm}}>
                  {chat.loadingOlder ? (
                    <ActivityIndicator color={colors.bluePrimary} />
                  ) : (
                    <CommunityButton
                      label={t('communityApp.chat.older')}
                      onPress={() => void chatStore.loadOlder(conversationId)}
                    />
                  )}
                </View>
              ) : undefined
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
          onSend={() => void send()}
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
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        testID="screen-community-chat">
        {renderBody()}
      </KeyboardAvoidingView>
    </CommunityGate>
  );
}
