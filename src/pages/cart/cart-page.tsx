/*
  Cart (customer). Totals are the server's (`lineTotal`, `subtotal`); the browser never adds money.
  Lines with `available: false` explain why and block checkout until they are fixed.
*/
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, Loader2, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';

import type { CartItem } from '@/api/types';
import { cartApi } from '@/api/endpoints';
import { ProductArt } from '@/components/product-art';
import { QuantityStepper } from '@/components/quantity-stepper';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/hooks/use-cart';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { queryKeys } from '@/lib/query';

const MAX_PER_LINE = 99;

function useCartMutations() {
  const queryClient = useQueryClient();
  const refetch = () => queryClient.invalidateQueries({ queryKey: queryKeys.cart() });
  return {
    // PATCH returns the whole cart: use it directly, no extra GET.
    setQuantity: useMutation({
      mutationFn: ({ lineId, quantity }: { lineId: string; quantity: number }) =>
        cartApi.setQuantity(lineId, quantity),
      onSuccess: (cart) => {
        queryClient.setQueryData(queryKeys.cart(), cart);
      },
      onError: refetch,
    }),
    // DELETE answers 204: refetch the cart.
    remove: useMutation({
      mutationFn: (lineId: string) => cartApi.removeLine(lineId),
      onSettled: refetch,
    }),
    clear: useMutation({ mutationFn: () => cartApi.clear(), onSettled: refetch }),
  };
}

export default function CartPage() {
  const cart = useCart();
  const m = useCartMutations();

  useEffect(() => {
    document.title = 'Your cart · Bazario';
  }, []);

  const items = cart.data?.items ?? [];
  const blocked = items.some((i) => !i.available);
  const busyLine = m.setQuantity.isPending
    ? m.setQuantity.variables.lineId
    : m.remove.isPending
      ? m.remove.variables
      : null;

  return (
    <div className="page-wrap py-10 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-8">
        <div className="flex flex-col gap-3">
          <p className="type-eyebrow">Your cart</p>
          <h1 className="type-h1">
            {cart.data && items.length > 0
              ? `${cart.data.itemCount} ${cart.data.itemCount === 1 ? 'item' : 'items'}`
              : 'Your cart'}
          </h1>
        </div>
        {items.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" disabled={m.clear.isPending}>
                Empty cart
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Empty your cart?</AlertDialogTitle>
                <AlertDialogDescription>
                  Every item comes out of your cart. Nothing is ordered or charged.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep items</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    m.clear.mutate();
                  }}
                >
                  Empty cart
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </header>

      {cart.isPending ? (
        <CartSkeleton />
      ) : cart.isError ? (
        <div role="alert" className="py-16 text-center">
          <p className="type-h3">Your cart didn't load</p>
          <p className="mt-2 text-ink-muted">{errorMessage(cart.error)}</p>
          <Button className="mt-6" variant="outline" onClick={() => void cart.refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="type-h2">Your cart is empty</p>
          <p className="mx-auto mt-3 max-w-md text-ink-muted">
            Add something from any seller: everything checks out together.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link to="/shop">
              Browse the shop
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-12 lg:grid-cols-12 lg:gap-16">
          <ul role="list" aria-label="Items in your cart" className="lg:col-span-8">
            {items.map((item) => (
              <CartLine
                key={item.id}
                item={item}
                busy={busyLine === item.id}
                onQuantity={(quantity) => {
                  m.setQuantity.mutate({ lineId: item.id, quantity });
                }}
                onRemove={() => {
                  m.remove.mutate(item.id);
                }}
              />
            ))}
          </ul>

          <aside aria-labelledby="summary-heading" className="lg:col-span-4">
            <div className="flex flex-col gap-5 rounded-sm bg-card p-6 lg:sticky lg:top-36">
              <h2 id="summary-heading" className="type-h3">
                Summary
              </h2>
              <dl className="grid gap-2 border-t pt-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Items</dt>
                  <dd className="tabular-nums">{cart.data.itemCount}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t pt-4">
                  <dt className="font-medium">Subtotal</dt>
                  <dd className="text-xl type-price">{formatMoney(cart.data.subtotal)}</dd>
                </div>
              </dl>
              <p className="text-xs text-ink-subtle">
                Prices are today's. They are locked in when you place the order.
              </p>
              {blocked && (
                <p role="alert" className="flex gap-2 text-sm text-warning">
                  <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                  Fix the items marked above before checking out.
                </p>
              )}
              {blocked ? (
                <Button size="lg" disabled>
                  Check out
                </Button>
              ) : (
                <Button asChild size="lg" variant="cta">
                  <Link to="/checkout">
                    Check out
                    <ArrowRight aria-hidden />
                  </Link>
                </Button>
              )}
              <Link
                to="/shop"
                className="inline-flex min-h-11 items-center justify-center text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Continue shopping
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function CartLine({
  item,
  busy,
  onQuantity,
  onRemove,
}: {
  item: CartItem;
  busy: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  return (
    <li className="grid grid-cols-[5.5rem_1fr] gap-x-5 gap-y-3 border-b py-6 sm:grid-cols-[7rem_1fr_auto]">
      <Link to={`/products/${item.productId}`} tabIndex={-1} aria-hidden className="row-span-2">
        <ProductArt
          name={item.name}
          category={{ slug: item.productId, name: '' }}
          size="sm"
          className="aspect-[4/5] rounded-sm"
        />
      </Link>
      <div className="min-w-0">
        <Link
          to={`/products/${item.productId}`}
          className="font-medium underline-offset-4 hover:underline"
        >
          {item.name}
        </Link>
        <p className="mt-1 text-sm text-ink-subtle">{formatMoney(item.unitPrice)} each</p>
        {!item.available && (
          <p className="mt-2 flex gap-2 text-sm text-warning">
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            Not available in this quantity any more. Lower the quantity or remove it.
          </p>
        )}
      </div>
      <p className="col-start-2 text-base type-price sm:col-start-3 sm:row-start-1 sm:text-right">
        {formatMoney(item.lineTotal)}
      </p>
      <div className="col-start-2 flex flex-wrap items-center gap-3 sm:col-span-2">
        <QuantityStepper
          label={`Quantity of ${item.name}`}
          value={item.quantity}
          max={MAX_PER_LINE}
          disabled={busy}
          onChange={onQuantity}
        />
        <Button variant="ghost" size="sm" disabled={busy} onClick={onRemove}>
          {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Trash2 aria-hidden />}
          Remove<span className="sr-only"> {item.name}</span>
        </Button>
      </div>
    </li>
  );
}

function CartSkeleton() {
  return (
    <div className="mt-8 grid gap-6 lg:w-2/3">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex gap-5 border-b pb-6">
          <Skeleton className="h-28 w-22" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-11 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}
