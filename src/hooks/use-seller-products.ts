import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { productsApi } from '@/api/endpoints';
import type { Product, ProductInput } from '@/api/types';
import { queryKeys } from '@/lib/query';

/**
 * Products the seller switched off during this visit. The API cannot list a seller's inactive
 * products (handoff 9), so this is the only way back to them without knowing the id.
 * Lives in the query cache under a private root, so it is dropped on sign-out.
 */
const SWITCHED_OFF = ['seller', 'switched-off'] as const;

export function useSwitchedOff() {
  return useQuery({
    queryKey: SWITCHED_OFF,
    queryFn: () => [] as Product[],
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export function useSellerProductMutations() {
  const queryClient = useQueryClient();
  const remember = (product: Product) => {
    queryClient.setQueryData<Product[]>(SWITCHED_OFF, (list = []) => {
      const rest = list.filter((p) => p.id !== product.id);
      return product.isActive ? rest : [product, ...rest];
    });
  };
  const forget = (id: string) => {
    queryClient.setQueryData<Product[]>(SWITCHED_OFF, (list = []) =>
      list.filter((p) => p.id !== id),
    );
  };
  const fresh = (product: Product) => {
    queryClient.setQueryData(queryKeys.product(product.id, true), product);
    queryClient.setQueryData(queryKeys.product(product.id, false), product);
    void queryClient.invalidateQueries({ queryKey: ['products', 'list'] });
    remember(product);
  };

  return {
    create: useMutation({
      mutationFn: (input: ProductInput) => productsApi.create(input),
      onSuccess: fresh,
      meta: { toastError: false },
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<ProductInput> }) =>
        productsApi.update(id, input),
      onSuccess: fresh,
      meta: { toastError: false },
    }),
    setActive: useMutation({
      mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
        productsApi.update(id, { isActive }),
      onSuccess: (product) => {
        fresh(product);
        toast.success(
          product.isActive
            ? `${product.name} is on sale again`
            : `${product.name} is switched off. Shoppers can't see it.`,
        );
      },
    }),
    remove: useMutation({
      mutationFn: (product: Product) => productsApi.remove(product.id),
      onSuccess: (_void, product) => {
        forget(product.id);
        queryClient.removeQueries({ queryKey: ['products', 'detail', product.id] });
        void queryClient.invalidateQueries({ queryKey: ['products', 'list'] });
        toast.success(`${product.name} is deleted`);
      },
    }),
  };
}
