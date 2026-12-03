import {railCategories} from '../src/features/content/logic/categoryTree';
import type {CategoryNode} from '../src/core/api/endpoints/content/catalogue.types';

const node = (id: number, name: string, totalCount: number, children: CategoryNode[] = []): CategoryNode => ({
  id,
  name,
  slug: name.toLowerCase(),
  parentId: null,
  thumbnailUrl: null,
  depth: 1,
  contentCount: 0,
  totalCount,
  children,
});

describe('rangées de Découvrir (catégories principales)', () => {
  it('classe par total_count, descendants compris', () => {
    const tree = [node(1, 'Musique', 32, [node(2, 'Hip-hop', 30)]), node(3, 'Code', 10), node(4, 'Art', 5), node(5, 'Sport', 1)];
    expect(railCategories(tree, 3).map(n => n.id)).toEqual([1, 3, 4]);
  });
  it('un parent sans contenu direct a sa rangée, sans sa sous-catégorie en double', () => {
    const tree = [node(1, 'Musique', 30, [node(2, 'Hip-hop', 30)])];
    expect(railCategories(tree, 3).map(n => n.id)).toEqual([1]);
  });
  it('écarte les catégories vides et ne modifie pas l\'arbre reçu', () => {
    const tree = [node(2, 'B', 0), node(1, 'A', 2)];
    expect(railCategories(tree, 3).map(n => n.id)).toEqual([1]);
    expect(tree.map(n => n.id)).toEqual([2, 1]);
  });
});
