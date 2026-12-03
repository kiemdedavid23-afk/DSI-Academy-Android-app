import {searchContent} from '@core/api/endpoints/content/catalogue.api';
import {createSearchStore} from '../src/features/content/store/searchStore';

jest.mock('@core/api/endpoints/content/catalogue.api');
const mSearch = searchContent as jest.Mock;

const page = {kind: 'success', query: 'x', items: [], limit: 20, offset: 0};

describe('recherche dans la catégorie', () => {
  beforeEach(() => mSearch.mockReset().mockResolvedValue(page));

  it('transmet category_id au Worker', async () => {
    await createSearchStore('video').setQuery('react', 7);
    expect(mSearch).toHaveBeenCalledWith(expect.objectContaining({query: 'react', type: 'video', categoryId: 7, offset: 0}));
  });
  it('sans catégorie : tout le type (categoryId absent)', async () => {
    await createSearchStore('audio').setQuery('jazz');
    expect(mSearch.mock.calls[0][0].categoryId).toBeUndefined();
  });
  it('la page suivante garde la catégorie de la recherche', async () => {
    const full = {...page, items: Array.from({length: 20}, (_, i) => ({id: i + 1}))};
    mSearch.mockResolvedValueOnce(full);
    const store = createSearchStore('video');
    await store.setQuery('react', 7);
    await store.loadMore();
    expect(mSearch.mock.calls[1][0]).toMatchObject({categoryId: 7, offset: 20});
  });
});
