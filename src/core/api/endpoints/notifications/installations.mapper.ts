import type {
  Installation,
  InstallationFailureKind,
  InstallationResult,
  InstallationsListResult,
} from './installations.types';

type Rec = Record<string, unknown>;

function asRecord(v: unknown): Rec | null {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Rec)
    : null;
}
function asString(v: unknown): string | null {
  return typeof v === 'string' ? v : null;
}

/** Ligne installation (snake_case du Worker, camelCase accepté). */
export function mapInstallation(raw: unknown): Installation | null {
  const r = asRecord(raw);
  if (!r) {
    return null;
  }
  const id = asString(r.id_installation) ?? asString(r.idInstallation) ?? asString(r.id);
  if (!id) {
    return null;
  }
  const locale = asString(r.locale);
  return {
    id,
    status: asString(r.status) ?? 'active',
    locale: locale === 'fr' || locale === 'en' ? locale : null,
    version: asString(r.version),
    platform: asString(r.platform),
    lastSeenAt: asString(r.last_seen_at) ?? asString(r.lastSeenAt),
  };
}

/** Renvoie le type d'échec, ou null si la réponse est un succès. */
function failureOf(
  status: number,
  body: unknown,
  bodyKind?: string,
): {errorKind: InstallationFailureKind; code: string | null} | null {
  const env = asRecord(body);
  const code = asString(env?.code);
  if (code === 'PUSH_NOT_OPTIONAL') {
    return {errorKind: 'notOptional', code};
  }
  if (status === 401 || status === 403) {
    return {errorKind: 'unauthorized', code};
  }
  if (status === 404) {
    return {errorKind: 'notFound', code};
  }
  if (status === 409) {
    return {errorKind: 'conflict', code};
  }
  if (status === 422) {
    return {errorKind: 'validation', code};
  }
  if (status === 429 || status === 503) {
    return {errorKind: 'unavailable', code};
  }
  if (status >= 400) {
    return {errorKind: 'server', code};
  }
  if (bodyKind === 'invalid' || (env && env.success === false)) {
    return {errorKind: 'server', code};
  }
  return null;
}

export function mapInstallationResult(
  status: number,
  body: unknown,
  bodyKind?: string,
): InstallationResult {
  const fail = failureOf(status, body, bodyKind);
  if (fail) {
    return {kind: 'failure', ...fail};
  }
  const env = asRecord(body);
  const installation = mapInstallation(env && 'data' in env ? env.data : body);
  if (!installation) {
    return {kind: 'failure', errorKind: 'server', code: null};
  }
  return {kind: 'success', installation};
}

export function mapInstallationsList(
  status: number,
  body: unknown,
  bodyKind?: string,
): InstallationsListResult {
  const fail = failureOf(status, body, bodyKind);
  if (fail) {
    return {kind: 'failure', ...fail};
  }
  const env = asRecord(body);
  const data = env && 'data' in env ? env.data : body;
  const arr = Array.isArray(data) ? data : [];
  return {
    kind: 'success',
    items: arr
      .map(mapInstallation)
      .filter((x): x is Installation => x !== null),
  };
}
