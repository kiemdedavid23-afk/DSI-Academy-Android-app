/**
 * Lecture des trames du serveur (§8.6.2 et §8.6.3). Ne lance jamais :
 * toute trame illisible ou inconnue donne `{kind: 'ignored'}`.
 */

import type {RealtimeEvent, RealtimeEventType, RealtimeHello} from './types';

const KNOWN_EVENTS: ReadonlySet<string> = new Set<RealtimeEventType>([
  'message.created',
  'support.message',
  'call.incoming',
  'call.joined',
  'call.connected',
  'call.ended',
]);

export type ParsedFrame =
  | {kind: 'hello'; hello: RealtimeHello}
  | {kind: 'event'; event: RealtimeEvent}
  | {kind: 'pong'}
  | {kind: 'auth.ok'; expiresAt: number}
  | {kind: 'auth.error'; code: string | null}
  | {kind: 'ignored'};

const IGNORED: ParsedFrame = {kind: 'ignored'};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function parseFrame(raw: unknown): ParsedFrame {
  if (typeof raw !== 'string') {
    return IGNORED;
  }
  if (raw === 'pong') {
    return {kind: 'pong'};
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return IGNORED;
  }
  const f = asRecord(json);
  if (!f || typeof f.t !== 'string') {
    return IGNORED;
  }
  switch (f.t) {
    case 'hello': {
      const serverTime = num(f.serverTime);
      const expiresAt = num(f.expiresAt);
      if (
        serverTime === null ||
        expiresAt === null ||
        typeof f.memberId !== 'string'
      ) {
        return IGNORED;
      }
      return {
        kind: 'hello',
        hello: {v: num(f.v) ?? 1, memberId: f.memberId, serverTime, expiresAt},
      };
    }
    case 'event': {
      const data = asRecord(f.data);
      const at = num(f.at);
      if (
        typeof f.type !== 'string' ||
        !KNOWN_EVENTS.has(f.type) ||
        typeof f.id !== 'string' ||
        at === null ||
        !data
      ) {
        // Type inconnu : ignoré sans planter (le protocole peut s'enrichir).
        return IGNORED;
      }
      return {
        kind: 'event',
        event: {type: f.type as RealtimeEventType, id: f.id, at, data},
      };
    }
    case 'pong':
      return {kind: 'pong'};
    case 'auth.ok': {
      const expiresAt = num(f.expiresAt);
      return expiresAt === null ? IGNORED : {kind: 'auth.ok', expiresAt};
    }
    case 'auth.error':
      return {
        kind: 'auth.error',
        code: typeof f.code === 'string' ? f.code : null,
      };
    default:
      return IGNORED;
  }
}
