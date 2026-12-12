import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { cartApi } from '@/api/endpoints';
import { queryKeys } from '@/lib/query';

/** POST /cart/items; the response is the whole cart, so it replaces the cached one directly. */
export function useAddToCart() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity?: number; name: string }) =>
      cartApi.add(productId, quantity),
    onSuccess: (cart, { name }) => {
      queryClient.setQueryData(queryKeys.cart(), cart);
      toast.success(`${name} is in your cart`, {
        action: { label: 'View cart', onClick: () => void navigate('/cart') },
      });
    },
  });
}
