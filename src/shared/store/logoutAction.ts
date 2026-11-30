/**
 * Déconnexion volontaire : l'appareil est d'abord révoqué côté Notifications
 * (plus aucun push), puis la session se termine. La révocation attend au plus
 * 3 s : la déconnexion n'est jamais bloquée par le réseau.
 * Une session qui expire d'elle-même n'a plus de preuve d'accès : la
 * révocation n'est alors pas possible (l'appareil sera repris par le
 * prochain compte qui s'y connecte, un jeton n'appartient qu'à une installation).
 */

import {sessionStore} from '@core/session';
import {installationsStore} from './installationsStore';

export const LOGOUT_REVOKE_TIMEOUT_MS = 3000;

export async function logoutMember(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>(resolve => {
    timer = setTimeout(resolve, LOGOUT_REVOKE_TIMEOUT_MS);
  });
  try {
    await Promise.race([installationsStore.revoke(), timeout]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
  await sessionStore.expireSession('loggedOut');
}
