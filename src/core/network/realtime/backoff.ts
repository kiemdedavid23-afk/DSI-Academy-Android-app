/**
 * Attente avant reconnexion (§8.6.5) : 1 s, 2 s, 4 s, 8 s… plafonnée à 30 s,
 * avec une part aléatoire de ± 30 % pour ne pas synchroniser les appareils.
 */

import {BACKOFF_BASE_MS, BACKOFF_JITTER, BACKOFF_MAX_MS} from './constants';

/**
 * @param attempt numéro de la tentative (0 = première reconnexion)
 * @param random  nombre dans [0, 1[ (injecté pour les tests)
 */
export function backoffDelayMs(attempt: number, random: number): number {
  const safe = Math.max(0, Math.floor(attempt));
  const base = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** Math.min(safe, 16));
  const spread = (random * 2 - 1) * BACKOFF_JITTER;
  return Math.max(0, Math.round(base * (1 + spread)));
}
