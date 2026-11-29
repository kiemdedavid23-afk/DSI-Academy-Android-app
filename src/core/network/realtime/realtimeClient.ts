/**
 * Client WebSocket Communauté (rapport 1.12.0, §8.6).
 *
 * Un seul canal de réception par appareil. Ce client ne connaît ni les écrans
 * ni les stores : il ouvre la connexion, la garde en vie, la rouvre quand il
 * le faut et remet les événements. La resynchronisation (§8.6.6) est faite
 * par le store, au signal `onOpen`.
 */

import {backoffDelayMs} from './backoff';
import {
  CLOSE_DEAD,
  CLOSE_NORMAL,
  CLOSE_PROOF_EXPIRED,
  CLOSE_REPLACED,
  CLOSE_TOO_LARGE,
  FALLBACK_AFTER_FAILURES,
  FALLBACK_RETRY_MS,
  HEARTBEAT_INTERVAL_MS,
  HELLO_TIMEOUT_MS,
  MAX_OPENS_PER_MINUTE,
  OPENS_WINDOW_MS,
  PONG_TIMEOUT_MS,
  PROOF_RENEW_LEAD_MS,
  REPLACED_LOOP_WINDOW_MS,
  STABLE_CONNECTION_MS,
} from './constants';
import {parseFrame} from './frames';
import type {
  RealtimeClient,
  RealtimeDeps,
  RealtimeListener,
  RealtimeProbeResult,
  RealtimeStatus,
  RealtimeStopReason,
  SocketLike,
} from './types';

type Timer = ReturnType<typeof setTimeout>;

/** Délai minimal entre deux renouvellements de preuve après un `auth.ok`. */
const MIN_RENEW_DELAY_MS = 30_000;
const SOCKET_OPEN = 1;

function defaultCreateSocket(
  url: string,
  headers: Record<string, string>,
): SocketLike {
  return new WebSocket(url, null, {headers}) as unknown as SocketLike;
}

export function createRealtimeClient(deps: RealtimeDeps): RealtimeClient {
  const now = deps.now ?? Date.now;
  const random = deps.random ?? Math.random;
  const createSocket = deps.createSocket ?? defaultCreateSocket;
  const isForeground = deps.isForeground ?? (() => true);

  const listeners = new Set<RealtimeListener>();

  let status: RealtimeStatus = 'idle';
  let started = false;
  /** Change à chaque arrêt : les travaux asynchrones en cours s'abandonnent. */
  let epoch = 0;
  /** Change à chaque connexion : les rappels d'une ancienne connexion sont ignorés. */
  let gen = 0;
  let socket: SocketLike | null = null;
  let opened = false;
  let openedAt = 0;
  /** serverTime − heure locale, mesurée au `hello` (écart d'horloge). */
  let clockOffset = 0;
  let attempt = 0;
  let failuresBeforeHello = 0;
  let renewedThisCycle = false;
  let lastReplacedAt = -Infinity;
  const opensLog: number[] = [];

  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let pongTimer: Timer | null = null;
  let helloTimer: Timer | null = null;
  let renewTimer: Timer | null = null;
  let reconnectTimer: Timer | null = null;

  // --- notifications -------------------------------------------------------

  function setStatus(next: RealtimeStatus, reason?: RealtimeStopReason) {
    if (next === status && reason === undefined) {
      return;
    }
    status = next;
    listeners.forEach(l => {
      try {
        l.onStatus?.(next, reason);
      } catch {
        // Un abonné défaillant ne doit pas casser la connexion.
      }
    });
  }

  // --- minuteurs -----------------------------------------------------------

  function clearConnectionTimers() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (pongTimer) {
      clearTimeout(pongTimer);
      pongTimer = null;
    }
    if (helloTimer) {
      clearTimeout(helloTimer);
      helloTimer = null;
    }
    if (renewTimer) {
      clearTimeout(renewTimer);
      renewTimer = null;
    }
  }

  function clearReconnectTimer() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function closeSocketQuietly(code: number) {
    const s = socket;
    socket = null;
    gen += 1; // les rappels de cette connexion sont désormais ignorés
    if (s) {
      s.onopen = null;
      s.onmessage = null;
      s.onerror = null;
      s.onclose = null;
      try {
        s.close(code);
      } catch {
        // déjà fermée
      }
    }
  }

  // --- arrêts --------------------------------------------------------------

  function stopWith(reason: RealtimeStopReason) {
    started = false;
    epoch += 1;
    clearConnectionTimers();
    clearReconnectTimer();
    closeSocketQuietly(CLOSE_NORMAL);
    opened = false;
    setStatus('stopped', reason);
  }

  // --- ouverture -----------------------------------------------------------

  function scheduleReconnect(delayMs: number, next: RealtimeStatus = 'waiting') {
    clearReconnectTimer();
    setStatus(next);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delayMs);
  }

  function connect() {
    if (!started) {
      return;
    }
    const proof = deps.getProof();
    if (!proof) {
      stopWith('no_proof');
      return;
    }

    // Le serveur accepte 10 ouvertures par minute : ne jamais le dépasser.
    const t = now();
    while (opensLog.length > 0 && t - opensLog[0] >= OPENS_WINDOW_MS) {
      opensLog.shift();
    }
    if (opensLog.length >= MAX_OPENS_PER_MINUTE) {
      scheduleReconnect(opensLog[0] + OPENS_WINDOW_MS - t);
      return;
    }
    opensLog.push(t);

    setStatus('connecting');
    closeSocketQuietly(CLOSE_NORMAL);
    clearConnectionTimers();
    opened = false;

    const myGen = gen;
    let sock: SocketLike;
    try {
      sock = createSocket(deps.getUrl(), {'X-Access-Proof': proof});
    } catch {
      void handleClose(CLOSE_DEAD, myGen);
      return;
    }
    socket = sock;
    sock.onmessage = ev => {
      if (myGen === gen) {
        handleMessage(ev.data);
      }
    };
    sock.onerror = () => {
      // La fermeture suit toujours : le traitement se fait dans onclose.
    };
    sock.onclose = ev => {
      if (myGen === gen) {
        void handleClose(ev.code ?? 1006, myGen);
      }
    };
    helloTimer = setTimeout(() => {
      helloTimer = null;
      if (myGen === gen && !opened) {
        forceClose(CLOSE_DEAD);
      }
    }, HELLO_TIMEOUT_MS);
  }

  /** Ferme une connexion jugée morte et suit le chemin normal de fermeture. */
  function forceClose(code: number) {
    const wasOpen = opened;
    clearConnectionTimers();
    closeSocketQuietly(code);
    void handleClose(code, gen, wasOpen);
  }

  // --- fermeture -----------------------------------------------------------

  async function handleClose(code: number, closedGen: number, wasOpenOverride?: boolean) {
    // Les `closedGen` périmés ne passent pas : forceClose a déjà fait avancer `gen`.
    if (closedGen !== gen && wasOpenOverride === undefined) {
      return;
    }
    const wasOpen = wasOpenOverride ?? opened;
    clearConnectionTimers();
    socket = null;
    opened = false;
    if (!started) {
      setStatus('idle');
      return;
    }
    const myEpoch = epoch;

    if (wasOpen) {
      failuresBeforeHello = 0;
      if (now() - openedAt >= STABLE_CONNECTION_MS) {
        attempt = 0;
      }
    }

    if (code === CLOSE_PROOF_EXPIRED) {
      const proof = await deps.renewProof().catch(() => null);
      if (myEpoch !== epoch) {
        return;
      }
      if (!proof) {
        stopWith('proof_rejected');
        return;
      }
      connect();
      return;
    }

    if (code === CLOSE_REPLACED) {
      const t = now();
      if (!isForeground() || t - lastReplacedAt < REPLACED_LOOP_WINDOW_MS) {
        stopWith('replaced');
        return;
      }
      lastReplacedAt = t;
      scheduleReconnect(backoffDelayMs(attempt, random()));
      attempt += 1;
      return;
    }

    if (code === CLOSE_TOO_LARGE) {
      stopWith('frame_too_large');
      return;
    }

    if (wasOpen) {
      scheduleReconnect(backoffDelayMs(attempt, random()));
      attempt += 1;
      return;
    }

    await handleFailureBeforeHello(myEpoch);
  }

  /** Échec avant `hello` : refus HTTP, réseau coupé ou temps réel indisponible. */
  async function handleFailureBeforeHello(myEpoch: number) {
    failuresBeforeHello += 1;

    let result: RealtimeProbeResult = {kind: 'unknown'};
    if (deps.probe) {
      try {
        result = await deps.probe();
      } catch {
        result = {kind: 'unknown'};
      }
      if (myEpoch !== epoch) {
        return;
      }
    }

    if (result.kind === 'stop') {
      stopWith('forbidden');
      return;
    }

    if (result.kind === 'renew') {
      if (renewedThisCycle) {
        stopWith('proof_rejected');
        return;
      }
      renewedThisCycle = true;
      const proof = await deps.renewProof().catch(() => null);
      if (myEpoch !== epoch) {
        return;
      }
      if (!proof) {
        stopWith('proof_rejected');
        return;
      }
      connect();
      return;
    }

    const extra = result.kind === 'wait' ? result.seconds * 1000 : 0;
    if (failuresBeforeHello >= FALLBACK_AFTER_FAILURES) {
      scheduleReconnect(Math.max(FALLBACK_RETRY_MS, extra), 'fallback');
      return;
    }
    const delay = Math.max(backoffDelayMs(attempt, random()), extra);
    attempt += 1;
    scheduleReconnect(delay);
  }

  // --- messages ------------------------------------------------------------

  function handleMessage(raw: unknown) {
    const frame = parseFrame(raw);
    if (frame.kind === 'ignored') {
      return;
    }
    if (frame.kind === 'hello') {
      if (opened) {
        return;
      }
      opened = true;
      openedAt = now();
      clockOffset = frame.hello.serverTime - openedAt;
      renewedThisCycle = false;
      failuresBeforeHello = 0;
      if (helloTimer) {
        clearTimeout(helloTimer);
        helloTimer = null;
      }
      setStatus('open');
      startHeartbeat();
      scheduleProofRenewal(frame.hello.expiresAt, 0);
      listeners.forEach(l => {
        try {
          l.onOpen?.(frame.hello);
        } catch {
          // voir setStatus
        }
      });
      return;
    }
    if (!opened) {
      return; // toute trame avant `hello` est ignorée
    }
    // Toute trame valide prouve que la connexion vit.
    if (pongTimer) {
      clearTimeout(pongTimer);
      pongTimer = null;
    }
    switch (frame.kind) {
      case 'event':
        listeners.forEach(l => {
          try {
            l.onEvent?.(frame.event);
          } catch {
            // voir setStatus
          }
        });
        return;
      case 'auth.ok':
        scheduleProofRenewal(frame.expiresAt, MIN_RENEW_DELAY_MS);
        return;
      case 'auth.error':
        // Preuve refusée : repartir sur une connexion neuve avec la preuve de la session.
        forceClose(CLOSE_DEAD);
        return;
      default:
        return;
    }
  }

  // --- battement de cœur ---------------------------------------------------

  function startHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
    }
    heartbeatTimer = setInterval(() => {
      const s = socket;
      if (!s || s.readyState !== SOCKET_OPEN) {
        return;
      }
      // Le minuteur est posé AVANT l'envoi : un pong immédiat doit pouvoir l'annuler.
      if (!pongTimer) {
        pongTimer = setTimeout(() => {
          pongTimer = null;
          forceClose(CLOSE_DEAD);
        }, PONG_TIMEOUT_MS);
      }
      try {
        s.send('ping');
      } catch {
        forceClose(CLOSE_DEAD);
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  // --- renouvellement de la preuve ----------------------------------------

  function scheduleProofRenewal(expiresAt: number, minDelayMs: number) {
    if (renewTimer) {
      clearTimeout(renewTimer);
    }
    const remaining = expiresAt - (now() + clockOffset);
    const delay = Math.max(minDelayMs, remaining - PROOF_RENEW_LEAD_MS);
    const myGen = gen;
    renewTimer = setTimeout(() => {
      renewTimer = null;
      void renewOnOpenConnection(myGen);
    }, delay);
  }

  async function renewOnOpenConnection(myGen: number) {
    const proof = await deps.renewProof().catch(() => null);
    const s = socket;
    if (!proof || myGen !== gen || !opened || !s || s.readyState !== SOCKET_OPEN) {
      // Sans nouvelle preuve, le serveur fermera à l'échéance (4401) : voir handleClose.
      return;
    }
    try {
      s.send(JSON.stringify({t: 'auth', proof}));
    } catch {
      forceClose(CLOSE_DEAD);
    }
  }

  // --- API publique --------------------------------------------------------

  return {
    start() {
      if (started) {
        return;
      }
      started = true;
      attempt = 0;
      failuresBeforeHello = 0;
      renewedThisCycle = false;
      connect();
    },
    stop() {
      started = false;
      epoch += 1;
      clearConnectionTimers();
      clearReconnectTimer();
      closeSocketQuietly(CLOSE_NORMAL);
      opened = false;
      setStatus('idle');
    },
    getStatus: () => status,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
