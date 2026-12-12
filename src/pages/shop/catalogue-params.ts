import type { ProductListParams, ProductSort } from '@/api/types';

export const PAGE_SIZE = 20;

export const SORTS: { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' },
];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONEY = /^\d{1,10}(\.\d{1,2})?$/;

/** Reads the catalogue filters from the URL, dropping anything the API would reject. */
export function readCatalogueParams(search: URLSearchParams): ProductListParams {
  const sort = search.get('sort');
  const categoryId = search.get('categoryId') ?? '';
  const minPrice = search.get('minPrice') ?? '';
  const maxPrice = search.get('maxPrice') ?? '';
  const page = Number(search.get('page') ?? '1');
  const text = (search.get('search') ?? '').trim().slice(0, 100);
  const validMin = MONEY.test(minPrice) ? minPrice : undefined;
  const validMax = MONEY.test(maxPrice) ? maxPrice : undefined;
  const swapped = validMin && validMax && Number(validMin) > Number(validMax);

  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
    sort: SORTS.some((s) => s.value === sort) ? (sort as ProductSort) : undefined,
    categoryId: UUID.test(categoryId) ? categoryId : undefined,
    search: text || undefined,
    minPrice: swapped ? validMax : validMin,
    maxPrice: swapped ? validMin : validMax,
  };
}

/** Next URL params: applies `changes`; any change other than `page` resets to page 1. */
export function nextCatalogueParams(
  current: URLSearchParams,
  changes: Partial<
    Record<'search' | 'categoryId' | 'sort' | 'minPrice' | 'maxPrice' | 'page', string | undefined>
  >,
): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (!value) next.delete(key);
    else next.set(key, value);
  }
  if (!('page' in changes)) next.delete('page');
  if (next.get('page') === '1') next.delete('page');
  if (next.get('sort') === 'newest') next.delete('sort');
  return next;
}
