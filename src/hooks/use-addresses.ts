import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addressesApi } from '@/api/endpoints';
import type { AddressInput } from '@/api/types';
import { queryKeys } from '@/lib/query';

/** The signed-in user's address book (not paginated; default first). */
export function useAddresses() {
  return useQuery({
    queryKey: queryKeys.addresses(),
    queryFn: ({ signal }) => addressesApi.list(signal),
    select: (res) => res.data,
  });
}

/**
 * Address mutations. The server moves the default flag around (first address, delete the
 * default...), so every mutation refetches the whole list instead of patching the cache.
 */
export function useAddressMutations() {
  const queryClient = useQueryClient();
  const refetch = () => queryClient.invalidateQueries({ queryKey: queryKeys.addresses() });
  return {
    create: useMutation({
      mutationFn: (input: AddressInput) => addressesApi.create(input),
      onSuccess: refetch,
      meta: { toastError: false },
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<AddressInput> }) =>
        addressesApi.update(id, input),
      onSuccess: refetch,
      meta: { toastError: false },
    }),
    setDefault: useMutation({
      mutationFn: (id: string) => addressesApi.setDefault(id),
      onSuccess: refetch,
    }),
    remove: useMutation({
      mutationFn: (id: string) => addressesApi.remove(id),
      onSuccess: refetch,
    }),
  };
}
