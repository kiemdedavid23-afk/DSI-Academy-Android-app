/**
 * Permission de notification Android 13+ (relève de l'app, pas du Worker).
 * Avant Android 13, la permission est accordée d'office.
 */

import notifee, {AuthorizationStatus} from '@notifee/react-native';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export function mapAuthorization(status: number): NotificationPermission {
  if (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  ) {
    return 'granted';
  }
  if (status === AuthorizationStatus.DENIED) {
    return 'denied';
  }
  return 'undetermined';
}

/** Lecture locale, sans afficher de demande. */
export async function readNotificationPermission(): Promise<NotificationPermission> {
  try {
    const settings = await notifee.getNotificationSettings();
    return mapAuthorization(settings.authorizationStatus);
  } catch {
    return 'undetermined';
  }
}

/** Affiche la demande système. Un refus ne bloque rien. */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    const settings = await notifee.requestPermission();
    return mapAuthorization(settings.authorizationStatus);
  } catch {
    return 'undetermined';
  }
}

/** Ouvre les réglages de notification d'Android pour cette app. */
export async function openSystemNotificationSettings(): Promise<void> {
  try {
    await notifee.openNotificationSettings();
  } catch {
    // rien : le membre peut les ouvrir lui-même
  }
}
