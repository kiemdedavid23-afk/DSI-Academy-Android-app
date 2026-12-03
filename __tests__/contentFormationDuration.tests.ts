import {programDuration, flattenParts, type ProgramItem} from '../src/features/content/logic/formationTree';
import type {PartItem} from '../src/core/utils/contentDisplay';

const mod = (i: number, d: number | null): ProgramItem => ({
  kind: 'module', key: `m${i}`, contentId: i, title: `M${i}`, type: 'video', depth: 0, durationSeconds: d,
});

const part = (linkId: number, own: number | null, aggregated: number | null): PartItem => ({
  index: linkId, linkId, kind: 'module', position: linkId, depth: 1,
  content: {
    id: linkId + 100, uid: null, type: 'video', slug: `s${linkId}`, title: `P${linkId}`, description: null,
    language: 'fr', level: null, thumbnailUrl: null, durationSeconds: own,
  },
  partsCount: 0, durationSeconds: aggregated, durationComplete: aggregated !== null, children: [],
});

describe('durées de formation', () => {
  it('somme des modules, complète si toutes les durées sont connues', () => {
    expect(programDuration([mod(1, 600), mod(2, 900)])).toEqual({seconds: 1500, complete: true});
  });
  it('une durée manquante : minimum, non complète', () => {
    expect(programDuration([mod(1, 600), mod(2, null)])).toEqual({seconds: 600, complete: false});
  });
  it('aucune durée : null', () => {
    expect(programDuration([mod(1, null)])).toEqual({seconds: null, complete: false});
  });
  it('la durée de la partie (Worker, repli fichier) prime sur celle du contenu', () => {
    const items = flattenParts([part(1, null, 420)]);
    expect(items[0]).toMatchObject({kind: 'module', durationSeconds: 420});
  });
});
