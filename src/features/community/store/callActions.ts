/**
 * Appels : POINT D'ENTRÉE UNIQUE depuis les écrans de la Communauté (fiche d'un membre,
 * en-tête d'une discussion). Aujourd'hui en maquette : le bouton « Appeler » est affiché
 * mais aucun appel ne part. Pour brancher les appels (Partie D), il suffit de :
 *  1. passer CALLS_READY à true ;
 *  2. remplacer le corps de `startCallAction` (demande au Worker, ouverture de l'écran d'appel).
 * Les écrans n'ont rien d'autre à changer : ils affichent `errorKey` en cas d'échec.
 */

export type CallKind = 'audio' | 'video';

export type CallActionResult = {ok: true} | {ok: false; errorKey: string};

/** Vrai quand les appels sont branchés. */
export const CALLS_READY = false;

export async function startCallAction(
  userId: string,
  kind: CallKind = 'audio',
): Promise<CallActionResult> {
  if (!CALLS_READY || userId === '') {
    return {
      ok: false,
      errorKey:
        kind === 'video'
          ? 'communityApp.errors.videoUnavailable'
          : 'communityApp.errors.callsUnavailable',
    };
  }
  // À brancher (Partie D).
  return {ok: false, errorKey: 'communityApp.errors.callsUnavailable'};
}
