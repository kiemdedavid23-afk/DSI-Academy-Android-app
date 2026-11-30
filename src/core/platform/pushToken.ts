/**
 * Jeton push FCM (API système, aucun affichage : R-LAY-2).
 * Sans configuration Firebase sur le build, tout renvoie « pas de jeton » :
 * l'app reste utilisable, l'installation est enregistrée sans jeton.
 */

import {getApp} from '@react-native-firebase/app';
import {
  getMessaging,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';

export type PushToken = {token: string; projectId: string | null};

export async function readPushToken(): Promise<PushToken | null> {
  try {
    const app = getApp();
    const token = await getToken(getMessaging(app));
    if (!token) {
      return null;
    }
    return {token, projectId: app.options.projectId ?? null};
  } catch {
    return null;
  }
}

/** Appelle `listener` quand Firebase renouvelle le jeton. Renvoie l'arrêt. */
export function watchPushTokenRefresh(
  listener: (token: PushToken) => void,
): () => void {
  try {
    const app = getApp();
    return onTokenRefresh(getMessaging(app), token => {
      if (token) {
        listener({token, projectId: app.options.projectId ?? null});
      }
    });
  } catch {
    return () => undefined;
  }
}
