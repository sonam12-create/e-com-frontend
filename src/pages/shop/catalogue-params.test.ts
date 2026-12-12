import { describe, expect, it } from 'vitest';

import { nextCatalogueParams, PAGE_SIZE, readCatalogueParams } from './catalogue-params';

const CAT = '10000000-0000-4000-8000-000000000001';

describe('readCatalogueParams', () => {
  it('reads valid filters from the URL', () => {
    const p = readCatalogueParams(
      new URLSearchParams(
        `search=press&categoryId=${CAT}&sort=price_asc&minPrice=10&maxPrice=99.5&page=3`,
      ),
    );
    expect(p).toEqual({
      page: 3,
      limit: PAGE_SIZE,
      search: 'press',
      categoryId: CAT,
      sort: 'price_asc',
      minPrice: '10',
      maxPrice: '99.5',
    });
  });

  it('drops values the API would reject and swaps a reversed price range', () => {
    const p = readCatalogueParams(
      new URLSearchParams('categoryId=nope&sort=cheapest&minPrice=50&maxPrice=5&page=-2'),
    );
    expect(p).toMatchObject({
      page: 1,
      categoryId: undefined,
      sort: undefined,
      minPrice: '5',
      maxPrice: '50',
    });
    expect(readCatalogueParams(new URLSearchParams('minPrice=1.999')).minPrice).toBeUndefined();
  });
});

describe('nextCatalogueParams', () => {
  it('resets to page 1 when any filter changes', () => {
    const next = nextCatalogueParams(new URLSearchParams('search=a&page=4'), { search: 'ab' });
    expect(next.toString()).toBe('search=ab');
  });

  it('keeps other filters when paging, and drops defaults and empty values', () => {
    const current = new URLSearchParams(`categoryId=${CAT}&sort=name`);
    expect(nextCatalogueParams(current, { page: '2' }).toString()).toBe(
      `categoryId=${CAT}&sort=name&page=2`,
    );
    expect(nextCatalogueParams(current, { sort: 'newest', categoryId: undefined }).toString()).toBe(
      '',
    );
  });
});
