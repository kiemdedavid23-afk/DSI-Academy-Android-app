import * as api from '@core/api/endpoints/notifications/installations.api';
import {http} from '@core/network';
import {NetworkError} from '@core/network/errors';
import {sessionStore} from '@core/session';

jest.mock('@core/network', () => ({http: {service: jest.fn()}}));
jest.mock('@core/session', () => ({sessionStore: {getAccessProof: jest.fn()}}));

const m = {get: jest.fn(), post: jest.fn(), patch: jest.fn()};
const res = (status: number, body: unknown) =>
  Promise.resolve({status, ok: status < 300, body, bodyKind: 'json' as const});
const AUTH = {auth: 'accessProof'};

const ROW = {
  id_installation: 'INST-AAAA1111BBBB2222',
  user_id: 'u1',
  application_id: 'app.dsiacademy',
  platform: 'android',
  version: '0.1.0',
  push_token: 'secret',
  locale: 'fr',
  push_enabled: 1,
  status: 'active',
  last_seen_at: '2026-11-29T10:00:00.000Z',
};
const INPUT = {
  installationId: 'INST-AAAA1111BBBB2222',
  applicationId: 'app.dsiacademy',
  version: '0.1.0',
  locale: 'fr' as const,
  pushToken: 'tok',
  projectId: 'proj-1',
};

beforeEach(() => {
  Object.values(m).forEach(f => f.mockReset());
  (http.service as jest.Mock).mockReturnValue(m);
  (sessionStore.getAccessProof as jest.Mock).mockReturnValue('proof.sig');
});

describe('buildRegisterBody', () => {
  it('forme recommandée : pushRegistrations PRIMARY, jamais pushEnabled', () => {
    const body = api.buildRegisterBody(INPUT);
    expect(body).toEqual({
      idInstallation: INPUT.installationId,
      applicationId: 'app.dsiacademy',
      platform: 'android',
      version: '0.1.0',
      locale: 'fr',
      pushRegistrations: [
        {projectRole: 'PRIMARY', projectId: 'proj-1', registrationToken: 'tok'},
      ],
    });
    expect(JSON.stringify(body)).not.toMatch(/push_?enabled/i);
  });
  it('projet inconnu : forme historique pushToken', () => {
    const body = api.buildRegisterBody({...INPUT, projectId: null});
    expect(body.pushToken).toBe('tok');
    expect(body.pushRegistrations).toBeUndefined();
  });
  it('sans jeton : aucune clé de jeton, langue en', () => {
    const body = api.buildRegisterBody({...INPUT, pushToken: null, locale: 'en'});
    expect(body.pushToken).toBeUndefined();
    expect(body.pushRegistrations).toBeUndefined();
    expect(body.locale).toBe('en');
  });
});

describe('registerInstallation', () => {
  it('POST /api/installations avec la preuve, lit la ligne snake_case', async () => {
    m.post.mockReturnValue(res(200, {success: true, data: ROW}));
    const r = await api.registerInstallation(INPUT);
    expect(m.post).toHaveBeenCalledWith(
      '/api/installations',
      api.buildRegisterBody(INPUT),
      AUTH,
    );
    expect(r.kind).toBe('success');
    if (r.kind === 'success') {
      expect(r.installation).toMatchObject({
        id: 'INST-AAAA1111BBBB2222',
        status: 'active',
        locale: 'fr',
        platform: 'android',
      });
      expect(JSON.stringify(r.installation)).not.toContain('secret');
    }
  });
  it.each([
    [409, 'conflict'],
    [422, 'validation'],
    [401, 'unauthorized'],
    [503, 'unavailable'],
    [500, 'server'],
  ])('statut %i → %s', async (status, kind) => {
    m.post.mockReturnValue(res(status, {success: false, code: 'X'}));
    const r = await api.registerInstallation(INPUT);
    expect(r).toMatchObject({kind: 'failure', errorKind: kind});
  });
  it('PUSH_NOT_OPTIONAL → notOptional', async () => {
    m.post.mockReturnValue(res(422, {success: false, code: 'PUSH_NOT_OPTIONAL'}));
    const r = await api.registerInstallation(INPUT);
    expect(r).toMatchObject({kind: 'failure', errorKind: 'notOptional'});
  });
  it('erreur réseau → network', async () => {
    m.post.mockRejectedValue(new NetworkError());
    const r = await api.registerInstallation(INPUT);
    expect(r).toMatchObject({kind: 'failure', errorKind: 'network'});
  });
  it('sans preuve : aucun appel réseau', async () => {
    (sessionStore.getAccessProof as jest.Mock).mockReturnValue(null);
    const r = await api.registerInstallation(INPUT);
    expect(r).toMatchObject({kind: 'failure', errorKind: 'noProof'});
    expect(m.post).not.toHaveBeenCalled();
  });
});

describe('updateInstallation', () => {
  it('PATCH status revoked, identifiant encodé', async () => {
    m.patch.mockReturnValue(res(200, {success: true, data: {...ROW, status: 'revoked'}}));
    const r = await api.updateInstallation('INST/1', {status: 'revoked'});
    expect(m.patch).toHaveBeenCalledWith(
      '/api/installations/INST%2F1',
      {status: 'revoked'},
      AUTH,
    );
    expect(r.kind === 'success' && r.installation.status).toBe('revoked');
  });
  it('404 → notFound', async () => {
    m.patch.mockReturnValue(res(404, {success: false, code: 'NOT_FOUND'}));
    const r = await api.updateInstallation('x', {status: 'revoked'});
    expect(r).toMatchObject({kind: 'failure', errorKind: 'notFound'});
  });
});

describe('listInstallations', () => {
  it('liste sans jeton', async () => {
    m.get.mockReturnValue(res(200, {success: true, data: [ROW, {bad: true}]}));
    const r = await api.listInstallations();
    expect(m.get).toHaveBeenCalledWith('/api/installations', AUTH);
    expect(r.kind === 'success' && r.items.map(i => i.id)).toEqual([
      'INST-AAAA1111BBBB2222',
    ]);
  });
});
