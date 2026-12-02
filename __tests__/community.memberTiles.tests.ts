import {memberTileIds} from '../src/features/community/store/memberTiles';
import fr from '../src/shared/i18n/locales/community.fr.json';
import en from '../src/shared/i18n/locales/community.en.json';

const base = {self: false, blockedByMe: false, hasRelationId: false, hasHandle: true};

describe('boutons de la fiche d\'un membre', () => {
  it('contact : Message, Appeler, Copier', () => {
    expect(memberTileIds({...base, status: 'ACCEPTED'})).toEqual(['write', 'call', 'copy']);
  });

  it('inconnu : Ajouter, sans appel ni message', () => {
    expect(memberTileIds({...base, status: 'NONE'})).toEqual(['add', 'copy']);
  });

  it('invitation reçue : Accepter, Refuser (si la relation est connue)', () => {
    expect(memberTileIds({...base, status: 'PENDING_INCOMING', hasRelationId: true})).toEqual([
      'accept',
      'reject',
      'copy',
    ]);
    expect(memberTileIds({...base, status: 'PENDING_INCOMING'})).toEqual(['copy']);
  });

  it('invitation envoyée : Annuler', () => {
    expect(memberTileIds({...base, status: 'PENDING_OUTGOING', hasRelationId: true})).toEqual([
      'cancel',
      'copy',
    ]);
  });

  it('membre bloqué par moi : Débloquer seulement, même si c\'était un contact', () => {
    expect(memberTileIds({...base, status: 'ACCEPTED', blockedByMe: true})).toEqual([
      'unblock',
      'copy',
    ]);
  });

  it('mon profil : Mon profil, pas d\'appel', () => {
    expect(memberTileIds({...base, self: true, status: 'NONE'})).toEqual(['edit', 'copy']);
  });

  it('sans pseudonyme : pas de bouton Copier', () => {
    expect(memberTileIds({...base, hasHandle: false, status: 'ACCEPTED'})).toEqual(['write', 'call']);
  });

  it('les libellés Appeler existent en français et en anglais', () => {
    expect(fr.communityApp.member.tileCall).toBeTruthy();
    expect(en.communityApp.member.tileCall).toBeTruthy();
    expect(fr.communityApp.errors.callsUnavailable).toBeTruthy();
    expect(en.communityApp.errors.videoUnavailable).toBeTruthy();
  });
});
