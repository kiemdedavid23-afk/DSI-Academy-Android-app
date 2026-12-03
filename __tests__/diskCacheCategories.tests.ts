jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import {
  CATEGORY_CACHE_TTL_MS,
  cached,
  clearContentCache,
  invalidateCache,
  setCacheEnabled,
} from '@core/cache/diskCache';

const ok = (n: number) => ({kind: 'success' as const, n});

describe('cache des catégories', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(1_000_000);
    setCacheEnabled(true);
    await clearContentCache();
  });
  afterEach(() => {
    setCacheEnabled(false);
    jest.useRealTimers();
  });

  it('durée courte : une copie de 11 min est redemandée', async () => {
    const f = jest.fn().mockResolvedValueOnce(ok(1)).mockResolvedValueOnce(ok(2));
    await cached('categoryTree:video', f, CATEGORY_CACHE_TTL_MS);
    jest.setSystemTime(1_000_000 + 11 * 60_000);
    expect(await cached('categoryTree:video', f, CATEGORY_CACHE_TTL_MS)).toEqual(ok(2));
  });
  it('invalidateCache retire seulement les clés visées', async () => {
    const tree = jest.fn().mockResolvedValueOnce(ok(1)).mockResolvedValueOnce(ok(2));
    const other = jest.fn().mockResolvedValue(ok(9));
    await cached('categoryTree:video', tree);
    await cached('categoryTree:audio', other);
    await invalidateCache(['categoryTree:video']);
    expect(await cached('categoryTree:video', tree)).toEqual(ok(2));
    await cached('categoryTree:audio', other);
    expect(other).toHaveBeenCalledTimes(1);
  });
});
