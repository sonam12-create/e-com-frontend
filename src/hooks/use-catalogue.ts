import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { categoriesApi, productsApi } from '@/api/endpoints';
import type { ProductListParams } from '@/api/types';
import { queryKeys } from '@/lib/query';

/** Category list for filters and menus: `GET /categories?limit=50` is enough (handoff 4). */
export function useCategories() {
  const params = { limit: 50 };
  return useQuery({
    queryKey: queryKeys.categories(params),
    queryFn: ({ signal }) => categoriesApi.list(params, signal),
    staleTime: 5 * 60_000,
  });
}

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: queryKeys.products(params),
    queryFn: ({ signal }) => productsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** Anonymous by default (an expired token would 401 on this public route). */
export function useProduct(id: string, { withAuth = false, enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.product(id, withAuth),
    queryFn: ({ signal }) => productsApi.get(id, { withAuth, signal }),
    enabled,
  });
}
