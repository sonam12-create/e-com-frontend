import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { ordersApi } from '@/api/endpoints';
import type { ForwardStatus, OrderListParams } from '@/api/types';
import { orderRef, STATUS_LABEL } from '@/lib/orders';
import { queryKeys } from '@/lib/query';

export type OrdersScope = 'mine' | 'selling';

/**
 * Newest first. `mine`: your own orders (admins: all orders). `selling`: orders containing the
 * seller's products.
 */
export function useOrders(params: OrderListParams, scope: OrdersScope = 'mine') {
  return useQuery({
    queryKey: scope === 'selling' ? queryKeys.sellingOrders(params) : queryKeys.orders(params),
    queryFn: ({ signal }) =>
      scope === 'selling' ? ordersApi.listSelling(params, signal) : ordersApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.order(id),
    queryFn: ({ signal }) => ordersApi.get(id, signal),
  });
}

/** POST /orders/:id/cancel: updates the order in place and refreshes lists (stock came back). */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ordersApi.cancel(id),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(order.id), order);
      void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(`Order ${orderRef(order.id)} is cancelled`);
    },
  });
}

/** PATCH /orders/:id/status (seller of an item, or admin): forward only. */
export function useSetOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ForwardStatus }) =>
      ordersApi.setStatus(id, status),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(order.id), order);
      void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
      toast.success(`Order ${orderRef(order.id)} is ${STATUS_LABEL[order.status].toLowerCase()}`);
    },
  });
}
