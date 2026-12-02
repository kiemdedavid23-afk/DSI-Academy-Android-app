import {CALLS_READY, startCallAction} from '../src/features/community/store/callActions';

describe('appels (maquette, point d\'entrée unique)', () => {
  it('les appels ne sont pas encore branchés', () => {
    expect(CALLS_READY).toBe(false);
  });

  it('un appel audio répond « indisponible » sans rien envoyer', async () => {
    await expect(startCallAction('DSI-2')).resolves.toEqual({
      ok: false,
      errorKey: 'communityApp.errors.callsUnavailable',
    });
  });

  it('un appel vidéo répond « vidéo indisponible »', async () => {
    await expect(startCallAction('DSI-2', 'video')).resolves.toEqual({
      ok: false,
      errorKey: 'communityApp.errors.videoUnavailable',
    });
  });
});
