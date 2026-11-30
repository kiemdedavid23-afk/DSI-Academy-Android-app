/**
 * Support DSI (reprend site : CommunitySupportPage.jsx). Fil unique avec
 * l'équipe : messages du plus ancien au plus récent, réponses reçues en direct
 * (WebSocket), 4 000 caractères au plus. L'envoi passe par
 * POST /support/messages avec un `messageId` : un texte renvoyé après un échec
 * ne crée jamais de doublon. Pas de pièces jointes.
 */

import React, {useEffect, useMemo, useState, useSyncExternalStore} from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  View,
} from 'react-native';
import type {SupportMessage} from '../store/communityTypes';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {ChatBackground} from '../components/ChatBackground';
import {CommunityBubble} from '../components/CommunityBubble';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityComposer} from '../components/CommunityComposer';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityState} from '../components/CommunityState';
import {formatClock} from '../format';
import {useCommunityRealtime} from '../hooks/useCommunityRealtime';
import {useForegroundFallbackRefresh} from '../hooks/useForegroundFallbackRefresh';
import {markSupportRead} from '../store/communityNotificationsStore';
import {useChatTheme} from '../store/chatThemeStore';
import {supportStore} from '../store/supportStore';

const MAX_LENGTH = 4000;

type Props = {
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunitySupportScreen({onOpenProfile, onOpenSubscription}: Props) {
  const {t, i18n} = useTranslation();
  const {colors, spacing} = useTheme();
  const chat = useSyncExternalStore(
    cb => supportStore.subscribe(cb),
    () => supportStore.getState(),
  );
  const {theme} = useChatTheme();
  const [text, setText] = useState('');

  useEffect(() => {
    void supportStore.open();
  }, []);
  // Réponses de l'équipe en direct ; le fil est rattrapé à chaque (ré)ouverture.
  useCommunityRealtime({support: true});
  useForegroundFallbackRefresh(() => void supportStore.poll(), chat.status === 'ready');
  // Les réponses de l'équipe sont lues dès que le fil est ouvert.
  useEffect(() => {
    if (chat.status === 'ready') {
      void markSupportRead();
    }
  }, [chat.status, chat.messages.length]);

  // Liste inversée : le plus récent en bas, sans calcul de défilement.
  const data = useMemo(() => [...chat.messages].reverse(), [chat.messages]);

  const send = async () => {
    const res = await supportStore.send(text);
    if (res.ok) {
      setText('');
    }
  };

  const renderBubble = ({item}: {item: SupportMessage}) => (
    <CommunityBubble
      mine={!item.official}
      author={item.displayName || t('communityApp.titles.support')}
      body={item.kind === 'file' && !item.body ? t('communityApp.chats.fileMessage') : item.body}
      time={`${!item.official && item.deliveredToAdminAt ? `${t('communityApp.support.delivered')} · ` : ''}${formatClock(item.createdAt, i18n.language)}`}
      testID={`community-support-message-${item.id}`}
    />
  );

  const renderBody = () => {
    if (chat.status === 'loading') {
      return (
        <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}} testID="community-support-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (chat.status === 'error') {
      return (
        <CommunityState
          alert
          title={t('communityApp.errors.title')}
          message={t(chat.errorKey ?? 'communityApp.errors.generic')}
          actionLabel={t('common.retry')}
          onAction={() => void supportStore.open()}
          testID="community-support-error"
        />
      );
    }
    return (
      <>
        {data.length === 0 ? (
          <ChatBackground theme={theme} style={{flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl}}>
            <Text variant="bodySmall" testID="community-support-empty" style={{color: colors.onPhotoText, textAlign: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 16, backgroundColor: colors.onPhotoScrim, overflow: 'hidden'}}>
              {t('communityApp.support.empty')}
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
            onEndReached={() => void supportStore.loadOlder()}
            ListFooterComponent={
              chat.hasMore ? (
                <View style={{alignItems: 'center', padding: spacing.sm}}>
                  {chat.loadingOlder ? (
                    <ActivityIndicator color={colors.bluePrimary} />
                  ) : (
                    <CommunityButton
                      label={t('communityApp.chat.older')}
                      onPress={() => void supportStore.loadOlder()}
                    />
                  )}
                </View>
              ) : undefined
            }
            testID="community-support-list"
          />
          </ChatBackground>
        )}
        {chat.noticeKey ? (
          <Text
            variant="bodySmallStrong"
            color="error"
            accessibilityRole="alert"
            style={{paddingHorizontal: spacing.lg, paddingVertical: spacing.xs}}
            testID="community-support-notice">
            {t(chat.noticeKey)}
          </Text>
        ) : null}
        <CommunityComposer
          value={text}
          onChangeText={setText}
          onSend={() => void send()}
          placeholder={t('communityApp.support.placeholder')}
          maxLength={MAX_LENGTH}
          sending={chat.sending}
          testIDPrefix="community-support"
        />
      </>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        testID="screen-community-support">
        {renderBody()}
      </KeyboardAvoidingView>
    </CommunityGate>
  );
}
