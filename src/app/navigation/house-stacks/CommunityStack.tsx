/**
 * Pile Communauté. Les écrans ne connaissent pas la navigation : elle est
 * branchée ici. On entre directement sur les Discussions (pas de page d'accueil).
 * Lots livrés : trouver un membre, fiche membre,
 * contacts (C3), discussions, discussion, nouveau groupe (C4), espaces, espace,
 * nouvel espace et fil d'activité (C5), notifications, Support DSI et
 * réglages (C6). La création du
 * profil se fait dans l'espace membre.
 */

import React from 'react';
import {
  createNativeStackNavigator,
  type NativeStackHeaderProps,
  type NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import {useTranslation} from '@shared/i18n';
import {MemberHeader} from '@features/member-space/shell/components/MemberHeader';
import {CommunityChatHeader} from '@features/community/components/CommunityChatHeader';
import type {CommunityTarget} from '@features/community/components/CommunityHeader';
import {CommunityActivityScreen} from '@features/community/screens/CommunityActivityScreen';
import {CommunityChatScreen} from '@features/community/screens/CommunityChatScreen';
import {CommunityChatThemeScreen} from '@features/community/screens/CommunityChatThemeScreen';
import {CommunityChatsScreen} from '@features/community/screens/CommunityChatsScreen';
import {CommunityNewChatScreen} from '@features/community/screens/CommunityNewChatScreen';
import {CommunityCreateSpaceScreen} from '@features/community/screens/CommunityCreateSpaceScreen';
import {CommunityFindMemberScreen} from '@features/community/screens/CommunityFindMemberScreen';
import {CommunityNotificationsScreen} from '@features/community/screens/CommunityNotificationsScreen';
import {CommunityMemberScreen} from '@features/community/screens/CommunityMemberScreen';
import {CommunityNewGroupScreen} from '@features/community/screens/CommunityNewGroupScreen';
import {CommunitySettingsScreen} from '@features/community/screens/CommunitySettingsScreen';
import {CommunitySpaceScreen} from '@features/community/screens/CommunitySpaceScreen';
import {CommunitySpacesScreen} from '@features/community/screens/CommunitySpacesScreen';
import {CommunitySupportScreen} from '@features/community/screens/CommunitySupportScreen';

export type CommunityStackParamList = {
  Chats: undefined;
  /** `title` : nom affiché du pair, titre du groupe ou nom de l'espace, connu de l'écran appelant. */
  Chat: {id: string; title: string; type: 'direct' | 'group' | 'space'};
  NewGroup: undefined;
  Spaces: undefined;
  Space: {id: string};
  NewSpace: undefined;
  Activity: undefined;
  Notifications: undefined;
  Support: undefined;
  Settings: undefined;
  ChatTheme: undefined;
  Find: undefined;
  Contacts: undefined;
  Member: {ref: string};
};

const Stack = createNativeStackNavigator<CommunityStackParamList>();

/** Destinations de la coque (bandeau, onglets, menu) : une seule table pour les quatre écrans. */
function navigateTo(
  navigation: NativeStackNavigationProp<CommunityStackParamList>,
  target: CommunityTarget,
): void {
  switch (target) {
    case 'chats':
      navigation.navigate('Chats');
      return;
    case 'spaces':
      navigation.navigate('Spaces');
      return;
    case 'newChat':
      // La route garde le nom « Contacts » : les notifications de contact y mènent.
      navigation.navigate('Contacts');
      return;
    case 'newSpace':
      navigation.navigate('NewSpace');
      return;
    case 'find':
      navigation.navigate('Find');
      return;
    case 'newGroup':
      navigation.navigate('NewGroup');
      return;
    case 'notifications':
      navigation.navigate('Notifications');
      return;
    case 'support':
      navigation.navigate('Support');
      return;
    case 'activity':
      navigation.navigate('Activity');
      return;
    case 'settings':
      navigation.navigate('Settings');
      return;
    case 'chatTheme':
      navigation.navigate('ChatTheme');
      return;
    case 'profile':
      navigation.getParent()?.navigate('MemberSpace', {screen: 'MemberProfile'});
      return;
  }
}

/** En-tête de marque du site (icône, DSI Academy, mot d'accueil, cloche, heure). */
function CommunityBrandHeader({navigation}: NativeStackHeaderProps) {
  return (
    <MemberHeader
      showMenu={false}
      bellFirst
      welcomeKey="houses.welcome.community"
      onOpenDrawer={() => {}}
      onOpenNotifications={() =>
        navigation.getParent()?.navigate('MemberSpace', {screen: 'MemberNotifications'})
      }
    />
  );
}

/** En-tête d'une discussion : avatar, nom et accès à la fiche du membre. */
function CommunityChatNavHeader({route, navigation}: NativeStackHeaderProps) {
  const {id, title, type} = route.params as CommunityStackParamList['Chat'];
  return (
    <CommunityChatHeader
      conversationId={id}
      title={title}
      type={type}
      onBack={() => navigation.goBack()}
      onOpenMember={ref => navigation.navigate('Member', {ref})}
    />
  );
}

export function CommunityStack() {
  const {t} = useTranslation();
  return (
    <Stack.Navigator screenOptions={{headerShown: true}}>
      <Stack.Screen name="Chats" options={{header: CommunityBrandHeader}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityChatsScreen
              onNavigate={target => navigateTo(navigation, target)}
              onOpenChat={(id, title, type) => navigation.navigate('Chat', {id, title, type})}
              onOpenSupport={() => navigation.navigate('Support')}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Chat" options={{header: CommunityChatNavHeader, headerTransparent: true}}>
        {({route, navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityChatScreen
              conversationId={route.params.id}
              isGroup={route.params.type !== 'direct'}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="NewGroup" options={{title: t('communityApp.titles.newGroup')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityNewGroupScreen
              // Le groupe remplace l'écran de création : retour = liste des discussions.
              onCreated={(id, title) =>
                navigation.replace('Chat', {id, title, type: 'group'})
              }
              onOpenFind={() => navigation.navigate('Find')}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Spaces" options={{header: CommunityBrandHeader}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunitySpacesScreen
              onNavigate={target => navigateTo(navigation, target)}
              onOpenSpace={id => navigation.navigate('Space', {id})}
              onCreateSpace={() => navigation.navigate('NewSpace')}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Space" options={{title: t('communityApp.titles.space')}}>
        {({route, navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunitySpaceScreen
              spaceId={route.params.id}
              onOpenChat={(id, title) => navigation.navigate('Chat', {id, title, type: 'space'})}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="NewSpace" options={{title: t('communityApp.titles.newSpace')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityCreateSpaceScreen
              // L'espace remplace l'écran de création : retour = liste des espaces.
              onCreated={id => navigation.replace('Space', {id})}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Activity" options={{title: t('communityApp.titles.activity')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityActivityScreen
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Notifications" options={{title: t('communityApp.titles.notifications')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityNotificationsScreen
              onOpenChat={(id, title, type) => navigation.navigate('Chat', {id, title, type})}
              onOpenSupport={() => navigation.navigate('Support')}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Support" options={{title: t('communityApp.titles.support')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunitySupportScreen
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Settings" options={{title: t('communityApp.titles.settings')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunitySettingsScreen
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="ChatTheme" options={{title: t('communityApp.titles.chatTheme')}}>
        {() => <CommunityChatThemeScreen />}
      </Stack.Screen>
      <Stack.Screen name="Find" options={{title: t('communityApp.titles.find')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityFindMemberScreen
              onOpenMember={ref => navigation.navigate('Member', {ref})}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Contacts" options={{title: t('communityApp.titles.newChat')}}>
        {({navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityNewChatScreen
              onNavigate={target => navigateTo(navigation, target)}
              onOpenMember={ref => navigation.navigate('Member', {ref})}
              onOpenChat={(id, title) => navigation.navigate('Chat', {id, title, type: 'direct'})}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="Member" options={{title: t('communityApp.titles.member')}}>
        {({route, navigation}) => {
          const parent = navigation.getParent();
          return (
            <CommunityMemberScreen
              memberRef={route.params.ref}
              onOpenChat={(id, title) => navigation.navigate('Chat', {id, title, type: 'direct'})}
              onOpenProfile={() => parent?.navigate('MemberSpace', {screen: 'MemberProfile'})}
              onOpenSubscription={() =>
                parent?.navigate('MemberSpace', {screen: 'MemberSubscription'})
              }
            />
          );
        }}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
