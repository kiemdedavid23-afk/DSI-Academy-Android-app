import {fetchNavigation} from '@core/api/endpoints/content/parts.api';
import {moduleFromNeighbor, positionOf, type ProgramItem} from '../src/features/content/logic/formationTree';
import {createNeighborsStore} from '../src/features/content/store/neighborsStore';

jest.mock('@core/api/endpoints/content/parts.api');
const mNav = fetchNavigation as jest.Mock;

const summary = (id: number, type: string) => ({
  id, uid: null, type, slug: `s${id}`, title: `T${id}`, description: null, language: 'fr', level: null,
  thumbnailUrl: null, durationSeconds: 90,
});
const neighbor = (id: number, type = 'video') => ({linkId: id + 10, kind: 'lesson', position: id, content: summary(id, type), partsCount: 0});

describe('voisins de module via /navigation', () => {
  it('convertit un voisin en module, ignore une section', () => {
    expect(moduleFromNeighbor(neighbor(5))).toMatchObject({kind: 'module', contentId: 5, type: 'video', durationSeconds: 90});
    expect(moduleFromNeighbor(neighbor(6, 'training'))).toBeNull();
    expect(moduleFromNeighbor(null)).toBeNull();
  });
  it('rang local dans le programme chargé', () => {
    const mod = (i: number): ProgramItem => ({kind: 'module', key: `m${i}`, contentId: i, title: 'x', type: 'audio', depth: 0, durationSeconds: null});
    expect(positionOf([mod(1), mod(2), mod(3)], 2)).toEqual({index: 2, total: 3});
    expect(positionOf([mod(1)], 9)).toBeNull();
  });
  it('le store garde précédent, suivant, rang et total du Worker', async () => {
    mNav.mockResolvedValue({kind: 'success', navigation: {previous: neighbor(4), next: neighbor(6), index: 5, total: 12}});
    const s = createNeighborsStore();
    await s.load(5);
    expect(mNav).toHaveBeenCalledWith(5, 'work');
    expect(s.getState()).toMatchObject({id: 5, index: 5, total: 12, prev: {contentId: 4}, next: {contentId: 6}});
  });
  it('404 NOT_A_PART : aucune barre', async () => {
    mNav.mockResolvedValue({kind: 'failure', errorKind: 'notFound', status: 404, code: 'NOT_A_PART'});
    const s = createNeighborsStore();
    await s.load(8);
    expect(s.getState()).toMatchObject({id: 8, prev: null, next: null});
  });
});
