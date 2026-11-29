/**
 * Types du client temps réel (rapport Communauté 1.12.0, §8.6).
 * Aucun design, aucune adresse : `core` pur (R-LAY-2).
 */

export type RealtimeEventType =
  | 'message.created'
  | 'support.message'
  | 'call.incoming'
  | 'call.joined'
  | 'call.connected'
  | 'call.ended';

/** Événement remis par le serveur (trame `event`). */
export type RealtimeEvent = {
  type: RealtimeEventType;
  /** Message : identifiant du message ; appel : `<callId>:<type>`. */
  id: string;
  /** Heure d'émission (ms). */
  at: number;
  data: Record<string, unknown>;
};

/** Trame `hello`, toujours la première. */
export type RealtimeHello = {
  v: number;
  memberId: string;
  serverTime: number;
  expiresAt: number;
};

export type RealtimeStatus =
  /** Pas démarré, ou arrêté par l'application. */
  | 'idle'
  | 'connecting'
  | 'open'
  /** Attente avant une nouvelle tentative. */
  | 'waiting'
  /** Temps réel probablement coupé côté serveur : repli sobre (HTTP seul). */
  | 'fallback'
  /** Arrêt sans reconnexion automatique (voir `RealtimeStopReason`). */
  | 'stopped';

export type RealtimeStopReason =
  | 'no_proof'
  | 'proof_rejected'
  | 'forbidden'
  | 'replaced'
  | 'frame_too_large';

/** Résultat du diagnostic d'un refus avant ouverture. */
export type RealtimeProbeResult =
  | {kind: 'renew'}
  | {kind: 'stop'; code: string | null}
  | {kind: 'wait'; seconds: number}
  | {kind: 'unknown'};

export type RealtimeListener = {
  onStatus?: (status: RealtimeStatus, reason?: RealtimeStopReason) => void;
  onEvent?: (event: RealtimeEvent) => void;
  /** Appelé à chaque ouverture réussie : c'est le moment de se resynchroniser (§8.6.6). */
  onOpen?: (hello: RealtimeHello) => void;
};

/** Ce que le client attend d'une connexion (WebSocket de React Native ou faux en test). */
export type SocketLike = {
  readonly readyState: number;
  send: (data: string) => void;
  close: (code?: number, reason?: string) => void;
  onopen: ((ev: unknown) => void) | null;
  onmessage: ((ev: {data: unknown}) => void) | null;
  onclose: ((ev: {code?: number}) => void) | null;
  onerror: ((ev: unknown) => void) | null;
};

export type RealtimeDeps = {
  /** Adresse wss:// complète. */
  getUrl: () => string;
  /** Preuve d'accès courante, ou null. */
  getProof: () => string | null;
  /** Obtient une nouvelle preuve (et la range dans la session) ; null si impossible. */
  renewProof: () => Promise<string | null>;
  /** Diagnostic après un refus avant ouverture (le WebSocket natif n'expose pas le statut HTTP). */
  probe?: () => Promise<RealtimeProbeResult>;
  /** Faux en test ; par défaut le WebSocket de React Native. */
  createSocket?: (url: string, headers: Record<string, string>) => SocketLike;
  /** Vrai si l'application est au premier plan (défaut : toujours vrai). */
  isForeground?: () => boolean;
  now?: () => number;
  random?: () => number;
};

export type RealtimeClient = {
  start: () => void;
  /** Ferme proprement et n'essaie plus de se reconnecter. */
  stop: () => void;
  getStatus: () => RealtimeStatus;
  subscribe: (listener: RealtimeListener) => () => void;
};
