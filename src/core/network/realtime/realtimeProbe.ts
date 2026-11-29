/**
 * Diagnostic d'un refus avant ouverture.
 *
 * Le WebSocket natif ne donne pas le statut HTTP d'un refus (§8.6.1) : il se
 * contente de se fermer. On relit alors une route Communauté ordinaire
 * (`GET /me`, mêmes règles d'accès) pour savoir quoi faire : renouveler la
 * preuve (401), ne plus se reconnecter (403), attendre (429).
 */

import {safeEnvelope} from '../envelope';
import {http} from '../httpClient';
import type {RealtimeProbeResult} from './types';

export async function probeRealtimeAccess(): Promise<RealtimeProbeResult> {
  const env = await safeEnvelope(
    http.service('community').get('/api/community/me', {auth: 'accessProof'}),
  );
  if (env.status === 401) {
    return {kind: 'renew'};
  }
  if (env.status === 403) {
    return {kind: 'stop', code: env.code};
  }
  if (env.status === 429 || env.code === 'RATE_LIMITED') {
    const s = Number(env.retryAfterSeconds);
    return {kind: 'wait', seconds: Number.isFinite(s) && s > 0 ? s : 30};
  }
  return {kind: 'unknown'};
}
