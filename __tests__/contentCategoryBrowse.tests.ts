import {
  fetchCatalogue,
  fetchCategoryBrowse,
  fetchCategoryTree,
} from '@core/api/endpoints/content/catalogue.api';
import {mapCategoryBrowse} from '@core/api/endpoints/content/catalogue.mapper';
import type {CategoryNode, Content} from '@core/utils/contentDisplay';
import {CATALOGUE_PAGE_SIZE} from '../src/features/content/store/catalogueStore';
import {createCategoryBrowseStore} from '../src/features/content/store/categoryBrowseStore';
import browseFixture from '../contracts/content/category.browse.json';

jest.mock('@core/api/endpoints/content/catalogue.api');

const mBrowse = fetchCategoryBrowse as jest.Mock;
const mCat = fetchCatalogue as jest.Mock;
const mTree = fetchCategoryTree as jest.Mock;

function node(id: number, name: string, children: CategoryNode[] = []): CategoryNode {
  return {
    id,
    name,
    slug: name.toLowerCase(),
    parentId: null,
    thumbnailUrl: null,
    depth: 2,
    contentCount: 1,
    totalCount: 1,
    children,
  };
}

function book(id: number): Content {
  return {
    id,
    uid: null,
    type: 'book',
    slug: `b-${id}`,
    title: `Livre ${id}`,
    description: null,
    language: 'fr',
    categoryId: null,
    editorialStatus: 'published',
    moderationStatus: 'active',
    metadata: {},
    level: null,
    durationSeconds: null,
    viewCount: 0,
    likeCount: 0,
    partsCount: 0,
    isPart: null,
    thumbnailUrl: null,
    createdAt: null,
    updatedAt: null,
  };
}

function browseOk(subs: CategoryNode[], items: Content[], nextCursor: {createdAt: number; id: number} | null = null) {
  return {
    kind: 'success',
    category: node(1, 'Mathématiques'),
    path: [{id: 1, name: 'Mathématiques', slug: 'mathematiques'}],
    subcategories: subs,
    items,
    nextCursor,
    hiddenCount: 0,
  };
}

beforeEach(() => jest.resetAllMocks());

describe('mapCategoryBrowse (contrat du Worker)', () => {
  it('lit la réponse réelle : catégorie, fil d\'Ariane, cartes, contenus directs, curseur', () => {
    const r = mapCategoryBrowse(200, browseFixture);
    expect(r.kind).toBe('success');
    if (r.kind !== 'success') {
      return;
    }
    expect(r.category.id).toBe(1);
    expect(r.category.totalCount).toBe(4);
    expect(r.category.contentCount).toBe(2);
    expect(r.path.map(p => p.id)).toEqual([1]);
    expect(r.subcategories.map(s => s.id)).toEqual([3, 2]);
    expect(r.subcategories.every(s => s.children.length === 0)).toBe(true);
    expect(r.items.map(i => i.id)).toEqual([4]);
    expect(r.nextCursor).toEqual({createdAt: 1800000024, id: 4});
  });

  it('catégorie introuvable : échec notFound avec le code du Worker', () => {
    const r = mapCategoryBrowse(404, {error: 'CATEGORY_NOT_FOUND'});
    expect(r).toMatchObject({kind: 'failure', errorKind: 'notFound', code: 'CATEGORY_NOT_FOUND'});
  });

  it('réponse sans sous-catégories ni contenus : contrat inattendu', () => {
    expect(mapCategoryBrowse(200, {category: {}})).toMatchObject({
      kind: 'failure',
      errorKind: 'invalidResponse',
    });
  });

  it('un contenu non publié est écarté et compté', () => {
    const draft = {...browseFixture.items[0], id: 99, editorial_status: 'draft'};
    const r = mapCategoryBrowse(200, {...browseFixture, items: [browseFixture.items[0], draft]});
    expect(r.kind === 'success' && r.items.length).toBe(1);
    expect(r.kind === 'success' && r.hiddenCount).toBe(1);
  });
});

describe('categoryBrowseStore', () => {
  it('ouvre une catégorie en UN appel : cartes triées en français, contenus directs, aucun GET /content', async () => {
    mBrowse.mockResolvedValue(browseOk([node(2, 'Éveil'), node(3, 'Algèbre')], [book(10)]));
    const s = createCategoryBrowseStore('book');
    await s.open(1);
    expect(mBrowse).toHaveBeenCalledTimes(1);
    expect(mBrowse).toHaveBeenCalledWith({type: 'book', categoryId: 1, limit: CATALOGUE_PAGE_SIZE});
    expect(mCat).not.toHaveBeenCalled();
    const st = s.getState();
    expect(st.status).toBe('success');
    expect(st.categoryId).toBe(1);
    expect(st.subcategories.map(c => c.name)).toEqual(['Algèbre', 'Éveil']);
    expect(st.items.map(i => i.id)).toEqual([10]);
  });

  it('la suite se demande par curseur, en mode exact, sans doublon', async () => {
    const cursor = {createdAt: 100, id: 10};
    mBrowse.mockResolvedValue(browseOk([], [book(11), book(10)], cursor));
    mCat.mockResolvedValue({kind: 'success', items: [book(10), book(9)], nextCursor: null, hiddenCount: 0});
    const s = createCategoryBrowseStore('book');
    await s.open(1);
    await s.loadMore();
    expect(mCat).toHaveBeenCalledWith({
      type: 'book',
      categoryId: 1,
      exactCategory: true,
      limit: CATALOGUE_PAGE_SIZE,
      cursor,
    });
    expect(s.getState().items.map(i => i.id)).toEqual([11, 10, 9]);
    expect(s.getState().nextCursor).toBeNull();
    await s.loadMore(); // plus de curseur : aucun appel
    expect(mCat).toHaveBeenCalledTimes(1);
  });

  it('rouvrir la même catégorie ne refait aucun appel ; null remet à zéro sans appel', async () => {
    mBrowse.mockResolvedValue(browseOk([node(2, 'A')], []));
    const s = createCategoryBrowseStore('book');
    await s.open(1);
    await s.open(1);
    expect(mBrowse).toHaveBeenCalledTimes(1);
    await s.open(null);
    expect(s.getState().categoryId).toBeNull();
    expect(s.getState().status).toBe('idle');
    expect(mBrowse).toHaveBeenCalledTimes(1);
  });

  it('Worker sans la route (404 NOT_FOUND) : cartes de l\'arbre, contenus directs en mode exact', async () => {
    mBrowse.mockResolvedValue({kind: 'failure', errorKind: 'notFound', status: 404, code: 'NOT_FOUND'});
    mTree.mockResolvedValue({
      kind: 'success',
      maxDepth: 8,
      items: [node(1, 'Mathématiques', [node(3, 'Sixième'), node(2, 'Cinquième')])],
    });
    mCat.mockResolvedValue({kind: 'success', items: [book(5)], nextCursor: null, hiddenCount: 0});
    const s = createCategoryBrowseStore('book');
    await s.open(1);
    expect(mCat).toHaveBeenCalledWith({
      type: 'book',
      categoryId: 1,
      exactCategory: true,
      limit: CATALOGUE_PAGE_SIZE,
    });
    const st = s.getState();
    expect(st.status).toBe('success');
    expect(st.subcategories.map(c => c.name)).toEqual(['Cinquième', 'Sixième']);
    expect(st.items.map(i => i.id)).toEqual([5]);
  });

  it('catégorie introuvable : état error avec le code, pour que l\'écran revienne à la liste', async () => {
    mBrowse.mockResolvedValue({kind: 'failure', errorKind: 'notFound', status: 404, code: 'CATEGORY_NOT_FOUND'});
    const s = createCategoryBrowseStore('book');
    await s.open(9);
    expect(s.getState().status).toBe('error');
    expect(s.getState().errorCode).toBe('CATEGORY_NOT_FOUND');
    expect(mCat).not.toHaveBeenCalled();
  });

  it('échec de la suite : liste conservée', async () => {
    mBrowse.mockResolvedValue(browseOk([], [book(1)], {createdAt: 1, id: 1}));
    mCat.mockResolvedValue({kind: 'failure', errorKind: 'network', status: null, code: null});
    const s = createCategoryBrowseStore('book');
    await s.open(1);
    await s.loadMore();
    expect(s.getState().items).toHaveLength(1);
    expect(s.getState().loadingMore).toBe(false);
  });

  it('ignore une réponse arrivée après un reset', async () => {
    let resolve!: (v: unknown) => void;
    mBrowse.mockReturnValue(new Promise(r => (resolve = r)));
    const s = createCategoryBrowseStore('book');
    const p = s.open(1);
    s.reset();
    resolve(browseOk([node(2, 'A')], [book(1)]));
    await p;
    expect(s.getState().items).toEqual([]);
    expect(s.getState().status).toBe('idle');
  });
});
