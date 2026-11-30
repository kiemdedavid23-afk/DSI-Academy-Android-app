/**
 * Ouverture de l'app en touchant une notification (API système, aucun
 * affichage : R-LAY-2). Quatre sources, une seule forme :
 * - push affiché par Android (app fermée ou en arrière-plan) : Firebase ;
 * - push affiché par l'app (premier plan) : Notifee.
 * Aucun contenu n'est journalisé.
 */

import notifee, {EventType} from '@notifee/react-native';
import {
  getInitialNotification,
  getMessaging,
  onNotificationOpenedApp,
} from '@react-native-firebase/messaging';

export type OpenedPush = {
  channelId: string | null;
  title: string;
  data: Record<string, string>;
};

function strings(raw: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw) {
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'string') {
        out[k] = v;
      } else if (typeof v === 'number') {
        out[k] = String(v);
      }
    }
  }
  return out;
}

type RemoteLike = {
  notification?: {title?: string; android?: {channelId?: string}};
  data?: Record<string, unknown>;
};
type NotifeeLike = {
  title?: string;
  data?: Record<string, unknown>;
  android?: {channelId?: string};
};

export function openedFromRemote(m: RemoteLike): OpenedPush {
  return {
    channelId: m.notification?.android?.channelId ?? null,
    title: m.notification?.title ?? '',
    data: strings(m.data),
  };
}

export function openedFromNotifee(n: NotifeeLike): OpenedPush {
  return {
    channelId: n.android?.channelId ?? null,
    title: n.title ?? '',
    data: strings(n.data),
  };
}

/** Notification qui a lancé l'app (app fermée). `null` si lancée autrement. */
export async function readInitialOpenedPush(): Promise<OpenedPush | null> {
  try {
    const remote = await getInitialNotification(getMessaging());
    if (remote) {
      return openedFromRemote(remote as unknown as RemoteLike);
    }
  } catch {
    // Firebase non configuré : on regarde Notifee.
  }
  try {
    const initial = await notifee.getInitialNotification();
    if (initial?.notification) {
      return openedFromNotifee(initial.notification as unknown as NotifeeLike);
    }
  } catch {
    // rien
  }
  return null;
}

/** Notification touchée alors que l'app tourne (arrière-plan ou premier plan). Renvoie l'arrêt. */
export function watchOpenedPush(listener: (push: OpenedPush) => void): () => void {
  const stops: Array<() => void> = [];
  try {
    stops.push(
      onNotificationOpenedApp(getMessaging(), m => {
        listener(openedFromRemote(m as unknown as RemoteLike));
      }),
    );
  } catch {
    // Firebase non configuré
  }
  try {
    stops.push(
      notifee.onForegroundEvent(({type, detail}) => {
        if (type === EventType.PRESS && detail.notification) {
          listener(openedFromNotifee(detail.notification as unknown as NotifeeLike));
        }
      }),
    );
  } catch {
    // rien
  }
  return () => stops.forEach(stop => stop());
}

/** Gestionnaire d'arrière-plan exigé par Notifee (le lancement passe par `readInitialOpenedPush`). À appeler une fois (index.js). */
export function registerBackgroundEventHandler(): void {
  try {
    notifee.onBackgroundEvent(async () => undefined);
  } catch {
    // rien
  }
}
