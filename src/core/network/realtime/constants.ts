/**
 * Constantes du temps réel Communauté (rapport Communauté 1.12.0, §8.6).
 * Un seul endroit : le client et les tests lisent ces valeurs.
 */

/** Route d'ouverture (service `community`). */
export const REALTIME_PATH = '/api/community/ws';

/** Battement de cœur : un `ping` toutes les 25 s (rapport : 25 à 30 s). */
export const HEARTBEAT_INTERVAL_MS = 25_000;
/** Sans `pong` après 10 s, la connexion est jugée morte. */
export const PONG_TIMEOUT_MS = 10_000;
/** Délai pour recevoir la trame `hello` après l'ouverture. */
export const HELLO_TIMEOUT_MS = 10_000;

/** Reconnexion : 1 s, 2 s, 4 s, 8 s… plafonnée à 30 s, ± 30 %. */
export const BACKOFF_BASE_MS = 1_000;
export const BACKOFF_MAX_MS = 30_000;
export const BACKOFF_JITTER = 0.3;
/** Une connexion tenue plus de 30 s remet l'attente à zéro. */
export const STABLE_CONNECTION_MS = 30_000;

/** Le serveur limite à 10 ouvertures par minute. */
export const MAX_OPENS_PER_MINUTE = 10;
export const OPENS_WINDOW_MS = 60_000;

/** La preuve est renouvelée 5 min avant son échéance. */
export const PROOF_RENEW_LEAD_MS = 5 * 60_000;

/** Après 3 échecs avant `hello`, on bascule en repli (temps réel coupé ?). */
export const FALLBACK_AFTER_FAILURES = 3;
/** En repli, nouvel essai au plus tôt après 1 min. */
export const FALLBACK_RETRY_MS = 60_000;

/** Un second 4409 dans cette fenêtre arrête la reconnexion (pas de boucle). */
export const REPLACED_LOOP_WINDOW_MS = 60_000;

/** Codes de fermeture (rapport §8.6.5). */
export const CLOSE_NORMAL = 1000;
export const CLOSE_TOO_LARGE = 1009;
export const CLOSE_PROOF_EXPIRED = 4401;
export const CLOSE_REPLACED = 4409;
/** Code utilisé par l'app quand elle ferme une connexion jugée morte. */
export const CLOSE_DEAD = 4000;
