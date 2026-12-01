/**
 * Actions sur la photo de profil, partagées par le bouton caméra du profil
 * et par le menu ⋮ de l'en-tête. Une seule logique, deux points d'entrée.
 * Retourne la clé de traduction de l'erreur, ou null si tout va bien.
 */

import {pickAndUploadAvatar, removeCommunityAvatarAction} from '@shared/store';

export async function changeProfilePhoto(): Promise<string | null> {
  const res = await pickAndUploadAvatar();
  if (res.ok === false) {
    return res.errorKey;
  }
  return null;
}

export async function removeProfilePhoto(): Promise<string | null> {
  const res = await removeCommunityAvatarAction();
  if (!res.ok) {
    return res.errorKey;
  }
  return null;
}
