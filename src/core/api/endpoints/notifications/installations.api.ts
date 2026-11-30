import {http} from '@core/network';
import {
  NetworkError,
  RequestAbortedError,
  TimeoutError,
} from '@core/network/errors';
import {sessionStore} from '@core/session';
import {
  mapInstallationResult,
  mapInstallationsList,
} from './installations.mapper';
import type {
  InstallationLocale,
  InstallationResult,
  InstallationsListResult,
  InstallationStatus,
  RegisterInstallationInput,
} from './installations.types';

const AUTH = {auth: 'accessProof'} as const;

function isNetwork(err: unknown): boolean {
  return (
    err instanceof NetworkError ||
    err instanceof TimeoutError ||
    err instanceof RequestAbortedError
  );
}

/**
 * Corps de `POST /api/installations`. Jamais de `pushEnabled` ni de
 * `push_enabled` (PUSH_NOT_OPTIONAL). Jeton : forme recommandée
 * `pushRegistrations[]` (PRIMARY) quand le projet est connu.
 */
export function buildRegisterBody(
  input: RegisterInstallationInput,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    idInstallation: input.installationId,
    applicationId: input.applicationId,
    platform: 'android',
    version: input.version,
    locale: input.locale,
  };
  if (input.pushToken) {
    if (input.projectId) {
      body.pushRegistrations = [
        {
          projectRole: 'PRIMARY',
          projectId: input.projectId,
          registrationToken: input.pushToken,
        },
      ];
    } else {
      body.pushToken = input.pushToken;
    }
  }
  return body;
}

export async function registerInstallation(
  input: RegisterInstallationInput,
): Promise<InstallationResult> {
  if (!sessionStore.getAccessProof()) {
    return {kind: 'failure', errorKind: 'noProof'};
  }
  try {
    const r = await http
      .service('notifications')
      .post('/api/installations', buildRegisterBody(input), AUTH);
    return mapInstallationResult(r.status, r.body, r.bodyKind);
  } catch (err) {
    return {kind: 'failure', errorKind: isNetwork(err) ? 'network' : 'server'};
  }
}

export async function updateInstallation(
  installationId: string,
  patch: {status?: InstallationStatus; locale?: InstallationLocale; version?: string},
): Promise<InstallationResult> {
  if (!sessionStore.getAccessProof()) {
    return {kind: 'failure', errorKind: 'noProof'};
  }
  try {
    const r = await http
      .service('notifications')
      .patch(
        `/api/installations/${encodeURIComponent(installationId)}`,
        patch,
        AUTH,
      );
    return mapInstallationResult(r.status, r.body, r.bodyKind);
  } catch (err) {
    return {kind: 'failure', errorKind: isNetwork(err) ? 'network' : 'server'};
  }
}

export async function listInstallations(): Promise<InstallationsListResult> {
  if (!sessionStore.getAccessProof()) {
    return {kind: 'failure', errorKind: 'noProof'};
  }
  try {
    const r = await http.service('notifications').get('/api/installations', AUTH);
    return mapInstallationsList(r.status, r.body, r.bodyKind);
  } catch (err) {
    return {kind: 'failure', errorKind: isNetwork(err) ? 'network' : 'server'};
  }
}
