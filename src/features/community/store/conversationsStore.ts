/** Liste des conversations (C4). Pas de compteur de non lus côté Worker (rapport §5). */

import {listConversations} from '@core/api/endpoints/community/conversations.api';
import type {ChatMessage, ConversationSummary} from '@core/api/endpoints/community/conversations.types';
import {isRateLimited} from '@core/network';
import {communityMeStore, createResourceStore, storeRegistry} from '@shared/store';

const TTL_MS = 10_000;

async function loadConversations(): Promise<ConversationSummary[]> {
  const res = await listConversations();
  if (res.kind !== 'success') {
    throw new Error(res.code ?? res.errorKind);
  }
  return res.items;
}

export const conversationsStore = createResourceStore<ConversationSummary[]>({
  ttlMs: TTL_MS,
  fetcher: loadConversations,
});

storeRegistry.register(conversationsStore);

/** Relecture (repli quand le direct est indisponible) : en pause tant que le Worker limite le débit. */
export function refreshConversations(): void {
  if (isRateLimited('community')) {
    return;
  }
  conversationsStore.load({force: true});
}

/**
 * Message reçu en direct : met à jour l'aperçu de la conversation et la remonte
 * en tête de liste, sans appel réseau.
 * @returns faux si la liste n'est pas chargée ou ne contient pas la conversation
 *          (nouvelle conversation : l'appelant relit alors la liste)
 */
export function applyIncomingMessage(conversationId: string, message: ChatMessage): boolean {
  const list = conversationsStore.getState().data;
  if (!list) {
    return false;
  }
  const found = list.find(c => c.id === conversationId);
  if (!found) {
    return false;
  }
  const updated: ConversationSummary = {
    ...found,
    lastMessage: message.kind === 'text' ? message.body : null,
    lastMessageAt: message.createdAt,
    lastMessageAuthor: message.author?.displayName ?? null,
    lastMessageMine: message.authorId !== '' && message.authorId === communityMeStore.getState().data?.userId,
  };
  conversationsStore.api.setState({
    data: [updated, ...list.filter(c => c.id !== conversationId)],
    updatedAt: Date.now(),
  });
  return true;
}
