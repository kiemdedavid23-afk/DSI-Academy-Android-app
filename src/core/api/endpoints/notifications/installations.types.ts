/**
 * Installations d'appareil (contrat Notifications V1.1.0, §6.1).
 * Le push n'est pas désactivable : aucun champ `pushEnabled` n'existe côté app.
 */

export type InstallationLocale = 'fr' | 'en';
export type InstallationStatus = 'active' | 'revoked';

export type RegisterInstallationInput = {
  installationId: string;
  applicationId: string;
  version: string;
  locale: InstallationLocale;
  /** Jeton FCM courant ; absent si Firebase n'est pas configuré sur ce build. */
  pushToken: string | null;
  /** Identifiant du projet Firebase du jeton (PRIMARY). */
  projectId: string | null;
};

export type Installation = {
  id: string;
  status: string;
  locale: InstallationLocale | null;
  version: string | null;
  platform: string | null;
  lastSeenAt: string | null;
};

export type InstallationFailureKind =
  | 'network'
  | 'server'
  | 'unavailable'
  | 'unauthorized'
  | 'noProof'
  | 'conflict'
  | 'validation'
  | 'notFound'
  | 'notOptional';

export type InstallationResult =
  | {kind: 'success'; installation: Installation}
  | {kind: 'failure'; errorKind: InstallationFailureKind; code?: string | null};

export type InstallationsListResult =
  | {kind: 'success'; items: Installation[]}
  | {kind: 'failure'; errorKind: InstallationFailureKind; code?: string | null};
