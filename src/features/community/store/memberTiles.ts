/**
 * Boutons d'action de la fiche d'un membre, selon la relation (jamais selon l'onglet
 * d'où l'on vient : la fiche relit l'état du membre à chaque ouverture).
 * Un contact peut être appelé ; un inconnu, une invitation ou un membre bloqué non.
 */

import type {ContactStatus} from '@core/api/endpoints/community/directory.types';

export type MemberTileId =
  | 'edit'
  | 'unblock'
  | 'write'
  | 'call'
  | 'add'
  | 'accept'
  | 'reject'
  | 'cancel'
  | 'copy';

export function memberTileIds(input: {
  self: boolean;
  blockedByMe: boolean;
  status: ContactStatus;
  hasRelationId: boolean;
  hasHandle: boolean;
}): MemberTileId[] {
  const {self, blockedByMe, status, hasRelationId, hasHandle} = input;
  const ids: MemberTileId[] = [];
  if (self) {
    ids.push('edit');
  } else if (blockedByMe) {
    ids.push('unblock');
  } else if (status === 'ACCEPTED') {
    ids.push('write', 'call');
  } else if (status === 'NONE') {
    ids.push('add');
  } else if (status === 'PENDING_INCOMING' && hasRelationId) {
    ids.push('accept', 'reject');
  } else if (status === 'PENDING_OUTGOING' && hasRelationId) {
    ids.push('cancel');
  }
  if (hasHandle) {
    ids.push('copy');
  }
  return ids;
}
