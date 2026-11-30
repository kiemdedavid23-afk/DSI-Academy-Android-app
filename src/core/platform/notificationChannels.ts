/**
 * Canaux de notification Android (API système, aucun affichage : R-LAY-2).
 * Les 5 noms d'identifiant sont ceux du contrat Notifications §9.1 bis :
 * Android range chaque push dans le canal nommé par le Worker.
 * `createChannel` est idempotent : rappeler avec les mêmes identifiants met
 * seulement le nom à jour (langue).
 */

import notifee, {AndroidImportance} from '@notifee/react-native';

export const CHANNEL_IDS = [
  'messages',
  'support',
  'contacts',
  'calls_missed',
  'quota',
] as const;
export type ChannelId = (typeof CHANNEL_IDS)[number];

export function isChannelId(value: unknown): value is ChannelId {
  return (
    typeof value === 'string' && (CHANNEL_IDS as readonly string[]).includes(value)
  );
}

const IMPORTANCE: Record<ChannelId, AndroidImportance> = {
  messages: AndroidImportance.HIGH,
  support: AndroidImportance.HIGH,
  contacts: AndroidImportance.DEFAULT,
  calls_missed: AndroidImportance.HIGH,
  quota: AndroidImportance.DEFAULT,
};

/** Crée (ou met à jour) les 5 canaux. Renvoie faux si Android refuse. */
export async function ensureNotificationChannels(
  labels: Record<ChannelId, string>,
): Promise<boolean> {
  try {
    await Promise.all(
      CHANNEL_IDS.map(id =>
        notifee.createChannel({id, name: labels[id], importance: IMPORTANCE[id]}),
      ),
    );
    return true;
  } catch {
    return false;
  }
}
