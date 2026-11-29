/**
 * Temps réel Communauté (B1) : client WebSocket sans écran ni store.
 */

export {createRealtimeClient} from './realtimeClient';
export {probeRealtimeAccess} from './realtimeProbe';
export {parseFrame} from './frames';
export {backoffDelayMs} from './backoff';
export * from './constants';
export type {
  RealtimeClient,
  RealtimeDeps,
  RealtimeEvent,
  RealtimeEventType,
  RealtimeHello,
  RealtimeListener,
  RealtimeProbeResult,
  RealtimeStatus,
  RealtimeStopReason,
  SocketLike,
} from './types';
