import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { ordersApi } from '@/api/endpoints';
import type { OrderListParams } from '@/api/types';
import { orderRef } from '@/lib/orders';
import { queryKeys } from '@/lib/query';

/** Your own orders (admins: all orders), newest first. */
export function useOrders(params: OrderListParams) {
  return useQuery({
    queryKey: queryKeys.orders(params),
    queryFn: ({ signal }) => ordersApi.list(params, signal),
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
