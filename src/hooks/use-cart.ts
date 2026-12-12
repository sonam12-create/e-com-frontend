import { useQuery } from '@tanstack/react-query';

import { cartApi } from '@/api/endpoints';
import { useAuth } from '@/auth/auth-context';
import { queryKeys } from '@/lib/query';

/** The signed-in customer's cart. Disabled for everyone else (the endpoint is customer-only). */
export function useCart() {
  const { hasRole } = useAuth();
  return useQuery({
    queryKey: queryKeys.cart(),
    queryFn: ({ signal }) => cartApi.get(signal),
    enabled: hasRole('customer'),
  });
}
