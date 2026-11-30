/**
 * Réception des push (API système, aucun affichage : R-LAY-2).
 *
 * Deux familles (contrat Notifications §9.1 bis) :
 * - B, « visible » : bloc `notification` ; app fermée ou en arrière-plan,
 *   Android l'affiche seul. Au premier plan, c'est l'app qui l'affiche.
 * - A, « données » (`call_incoming`, `call_cancelled`) : aucun bloc
 *   `notification` ; confiée à la Partie D, ignorée proprement d'ici là.
 * Aucun contenu de message n'est journalisé.
 */

import notifee from '@notifee/react-native';
import {
  getMessaging,
  onMessage,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import {isChannelId, type ChannelId} from './notificationChannels';

/** Forme minimale d'un message Firebase (ce dont on a besoin). */
export type RawPush = {
  notification?: {
    title?: string;
    body?: string;
    android?: {channelId?: string; tag?: string};
  };
  data?: Record<string, unknown>;
};

export type VisiblePush = {
  kind: 'visible';
  title: string;
  body: string;
  channelId: ChannelId | null;
  tag: string | null;
  data: Record<string, string>;
};
export type DataPush = {
  kind: 'data';
  type: string | null;
  data: Record<string, string>;
};
export type ParsedPush = VisiblePush | DataPush;

function stringData(raw: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw) {
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'string') {
        out[k] = v;
      }
    }
  }
  return out;
}

export function parsePushMessage(raw: RawPush): ParsedPush {
  const data = stringData(raw.data);
  const n = raw.notification;
  if (n && (n.title || n.body)) {
    const channel = n.android?.channelId;
    return {
      kind: 'visible',
      title: n.title ?? '',
      body: n.body ?? '',
      channelId: isChannelId(channel) ? channel : null,
      tag: n.android?.tag ?? null,
      data,
    };
  }
  return {kind: 'data', type: data.dsi_type ?? null, data};
}

/** Affiche un push « visible » reçu au premier plan. `tag` remplace la notification du même tag. */
export async function displayVisiblePush(push: VisiblePush): Promise<boolean> {
  try {
    await notifee.displayNotification({
      id: push.tag ?? undefined,
      title: push.title,
      body: push.body,
      data: push.data,
      android: {
        channelId: push.channelId ?? 'messages',
        pressAction: {id: 'default'},
      },
    });
    return true;
  } catch {
    return false;
  }
}

/** Écoute les push reçus au premier plan. Renvoie l'arrêt. */
export function watchForegroundPush(
  listener: (push: ParsedPush) => void,
): () => void {
  try {
    return onMessage(getMessaging(), message => {
      listener(parsePushMessage(message as unknown as RawPush));
    });
  } catch {
    return () => undefined;
  }
}

/**
 * Gestionnaire d'arrière-plan exigé par Firebase. Les push visibles sont
 * affichés par Android ; les push de données (appels) viendront en Partie D.
 * À appeler une fois, à la racine (index.js).
 */
export function registerBackgroundPushHandler(): void {
  try {
    setBackgroundMessageHandler(getMessaging(), async () => undefined);
  } catch {
    // Firebase non configuré sur ce build : pas de push.
  }
}
