import { MutationCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { ApiError } from '@/api/client';
import type {
  CategoryListParams,
  OrderListParams,
  ProductListParams,
  UserListParams,
} from '@/api/types';

import { errorMessage } from './errors';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Set false when the screen shows the error itself (forms, field errors). */
      toastError?: boolean;
    };
  }
}

/** Query keys. Keys under PRIVATE_ROOTS belong to the signed-in user and are dropped on logout. */
export const queryKeys = {
  categories: (params: CategoryListParams = {}) => ['categories', params] as const,
  category: (id: string) => ['categories', 'detail', id] as const,
  products: (params: ProductListParams = {}) => ['products', 'list', params] as const,
  product: (id: string, withAuth = false) => ['products', 'detail', id, withAuth] as const,
  cart: () => ['cart'] as const,
  addresses: () => ['addresses'] as const,
  orders: (params: OrderListParams = {}) => ['orders', 'list', params] as const,
  /** Under ['orders', 'list'] so every order-list invalidation reaches it too. */
  sellingOrders: (params: OrderListParams = {}) => ['orders', 'list', 'selling', params] as const,
  order: (id: string) => ['orders', 'detail', id] as const,
  users: (params: UserListParams = {}) => ['users', 'list', params] as const,
  user: (id: string) => ['users', 'detail', id] as const,
};

export const PRIVATE_ROOTS: readonly string[] = ['cart', 'addresses', 'orders', 'users', 'seller'];

const NO_RETRY_STATUSES = new Set([400, 401, 403, 404, 409, 422, 429]);

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // No polling: fresh data comes from focus refetches and mutation invalidation.
        refetchOnWindowFocus: true,
        retry: (failureCount, error) =>
          !(error instanceof ApiError && NO_RETRY_STATUSES.has(error.status)) && failureCount < 2,
      },
      mutations: { retry: false },
    },
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => {
        if (mutation.meta?.toastError === false) return;
        toast.error(errorMessage(error));
      },
    }),
  });
}
