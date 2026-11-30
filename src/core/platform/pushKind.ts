/**
 * Type d'un push « visible » (famille B), déduit du canal et des clés `data`
 * de routage (contrat Notifications §9.1 bis : pas de `dsi_type` pour la famille B).
 * Les push de données de la famille A (appels) portent `dsi_type` : « unknown » ici.
 * `contact_requested` et `contact_accepted` partagent le canal et la clé
 * `relationId` : un seul type « contact ».
 */

export type PushKind =
  | 'message'
  | 'support'
  | 'contact'
  | 'call_missed'
  | 'call_unanswered'
  | 'quota'
  | 'unknown';

export function classifyPush(input: {
  channelId: string | null;
  data: Record<string, string>;
}): PushKind {
  const {channelId, data} = input;
  if (data.dsi_type) {
    return 'unknown'; // famille A : Partie D
  }
  const isCall = (): PushKind =>
    data.raison !== undefined || data.mode !== undefined
      ? 'call_missed'
      : 'call_unanswered';

  switch (channelId) {
    case 'messages':
      return 'message';
    case 'support':
      return 'support';
    case 'contacts':
      return 'contact';
    case 'quota':
      return 'quota';
    case 'calls_missed':
      return isCall();
    default:
      break;
  }
  if (data.conversationType !== undefined) {
    return 'message';
  }
  if (data.conversationId !== undefined) {
    return 'support';
  }
  if (data.relationId !== undefined) {
    return 'contact';
  }
  if (data.periode !== undefined || data.quotaSecondes !== undefined) {
    return 'quota';
  }
  if (data.callId !== undefined) {
    return isCall();
  }
  return 'unknown';
}
