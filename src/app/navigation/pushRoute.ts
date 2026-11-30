/**
 * Table de routage des notifications Communauté (lot C3). Fonction pure.
 *
 * | Type                         | Écran                                        |
 * |------------------------------|----------------------------------------------|
 * | message_created              | Discussion (id, titre et type connus si possible) |
 * | support_message_created      | Support DSI                                  |
 * | contact_requested / accepted | Contacts                                     |
 * | call_missed / call_unanswered| Accueil Communauté (écran d'appels : Partie D) |
 * | call_monthly_quota_exhausted | Accueil Communauté                           |
 * | call_incoming / call_cancelled | aucun (Partie D)                           |
 */

import {classifyPush} from '@core/platform/pushKind';
import type {OpenedPush} from '@core/platform/pushOpened';

export type ChatType = 'direct' | 'group' | 'space';

export type PushRoute =
  | {screen: 'Chat'; id: string; title: string; type: ChatType}
  | {screen: 'Chats'}
  | {screen: 'Support'}
  | {screen: 'Contacts'}
  | {screen: 'Home'};

export type KnownConversation = {title: string; type: ChatType};

function isChatType(v: unknown): v is ChatType {
  return v === 'direct' || v === 'group' || v === 'space';
}

export function resolvePushRoute(
  opened: OpenedPush,
  known?: (conversationId: string) => KnownConversation | null,
): PushRoute | null {
  switch (classifyPush(opened)) {
    case 'message': {
      const id = opened.data.conversationId;
      if (!id) {
        return {screen: 'Chats'};
      }
      const conv = known?.(id) ?? null;
      const pushedType = opened.data.conversationType;
      return {
        screen: 'Chat',
        id,
        title: conv?.title ?? opened.title,
        type: conv?.type ?? (isChatType(pushedType) ? pushedType : 'direct'),
      };
    }
    case 'support':
      return {screen: 'Support'};
    case 'contact':
      return {screen: 'Contacts'};
    case 'call_missed':
    case 'call_unanswered':
    case 'quota':
      return {screen: 'Home'};
    default:
      return null;
  }
}
