/*
  Checkout (handoff 7). One Idempotency-Key per attempt, kept in a ref:
  - network error, 409 IDEMPOTENCY_IN_PROGRESS, 503, 429 → keep the key (a retry returns the
    original order, never a second one); IN_PROGRESS is retried here after a short wait.
  - 409 INSUFFICIENT_STOCK → reload the cart, name the item, NEW key next time.
  - 400 "Your cart is empty" → back to the cart. Anything else → new key next time.
*/
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Loader2, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { ordersApi } from '@/api/endpoints';
import type { Address, Cart } from '@/api/types';
import { AddressForm } from '@/components/address-form';
import { AddressLines } from '@/components/address-lines';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { useAddresses, useAddressMutations } from '@/hooks/use-addresses';
import { useCart } from '@/hooks/use-cart';
import { errorMessage, formatWait, isApiError, useRetryCountdown } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { queryKeys } from '@/lib/query';

const IN_PROGRESS_RETRIES = 3;
const IN_PROGRESS_WAIT_MS = 1500;
const sleep = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Errors after which the same attempt (and key) may be sent again. */
const keepsKey = (e: unknown) =>
  isApiError(e) &&
  (e.isNetwork ||
    e.code === 'IDEMPOTENCY_IN_PROGRESS' ||
    e.code === 'IDEMPOTENCY_UNAVAILABLE' ||
    e.code === 'RATE_LIMITED');

function usePlaceOrder(cart: Cart | undefined) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const keyRef = useRef<string | null>(null);
  const [problem, setProblem] = useState<{ text: string; toCart?: boolean } | null>(null);

  const mutation = useMutation({
    meta: { toastError: false },
    mutationFn: async (addressId: string) => {
      keyRef.current ??= crypto.randomUUID();
      const key = keyRef.current;
      for (let attempt = 0; ; attempt++) {
        try {
          return await ordersApi.checkout({ addressId }, key);
        } catch (e) {
          if (
            isApiError(e) &&
            e.code === 'IDEMPOTENCY_IN_PROGRESS' &&
            attempt < IN_PROGRESS_RETRIES
          ) {
            await sleep(IN_PROGRESS_WAIT_MS);
            continue;
          }
          throw e;
        }
      }
    },
    onMutate: () => {
      setProblem(null);
    },
    onSuccess: ({ order, replayed }) => {
      keyRef.current = null;
      queryClient.setQueryData(queryKeys.order(order.id), order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart() });
      void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void navigate(`/checkout/done/${order.id}`, { replace: true, state: { replayed } });
    },
    onError: (e) => {
      if (!keepsKey(e)) keyRef.current = null;
      if (isApiError(e) && e.code === 'INSUFFICIENT_STOCK') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.cart() });
        const productId = e.details[0]?.message;
        const name = cart?.items.find((i) => i.productId === productId)?.name;
        setProblem({
          text: `${name ?? 'An item'} sold out, or has less stock than you asked for. Update your cart, then place the order again.`,
          toCart: true,
        });
        return;
      }
      if (isApiError(e, 400) && /cart is empty/i.test(e.message)) {
        void navigate('/cart', { replace: true });
        return;
      }
      if (isApiError(e) && e.isNetwork) {
        setProblem({
          text: "The connection dropped before we heard back. Press Place order again: it won't create a second order.",
        });
        return;
      }
      if (isApiError(e) && e.code === 'RATE_LIMITED') return; // the countdown says it
      setProblem({ text: errorMessage(e) });
    },
  });

  return { mutation, problem };
}

export default function CheckoutPage() {
  const cart = useCart();
  const addresses = useAddresses();
  const { create } = useAddressMutations();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const { mutation: place, problem } = usePlaceOrder(cart.data);
  const retryIn = useRetryCountdown(place.error);

  useEffect(() => {
    document.title = 'Checkout · Bazario';
  }, []);

  const list = addresses.data ?? [];
  const selected: Address | undefined =
    list.find((a) => a.id === chosenId) ?? list.find((a) => a.isDefault) ?? list[0];
  const showForm = adding || (addresses.isSuccess && list.length === 0);
  const items = cart.data?.items ?? [];
  const blocked = items.some((i) => !i.available);

  if (cart.isPending || addresses.isPending) return <CheckoutSkeleton />;

  if (cart.isSuccess && items.length === 0 && !place.isSuccess) {
    return (
      <div className="page-wrap py-20 text-center">
        <h1 className="type-h2">Your cart is empty</h1>
        <p className="mt-3 text-ink-muted">Add something before checking out.</p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/shop">Browse the shop</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="page-wrap py-10 sm:py-14">
      <Link
        to="/cart"
        className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to cart
      </Link>
      <header className="flex flex-col gap-3 border-b pt-4 pb-8">
        <p className="type-eyebrow">Checkout</p>
        <h1 className="type-h1">Where should it go?</h1>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:gap-16">
        <section aria-labelledby="address-heading" className="lg:col-span-7">
          <h2 id="address-heading" className="type-h3">
            Delivery address
          </h2>
          {addresses.isError && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {errorMessage(addresses.error)}
            </p>
          )}

          {list.length > 0 && (
            <RadioGroup
              aria-labelledby="address-heading"
              value={selected?.id ?? ''}
              onValueChange={setChosenId}
              className="mt-6 gap-3"
            >
              {list.map((a) => (
                <Label
                  key={a.id}
                  htmlFor={`addr-${a.id}`}
                  className="flex cursor-pointer items-start gap-4 rounded-sm border p-5 font-normal transition-colors has-[[data-state=checked]]:border-ink"
                >
                  <RadioGroupItem id={`addr-${a.id}`} value={a.id} className="mt-1" />
                  <span className="grid gap-1">
                    <span className="text-xs font-medium tracking-wide text-ink-subtle uppercase">
                      {a.label ?? 'Address'}
                      {a.isDefault && ' · Default'}
                    </span>
                    <AddressLines address={a} />
                  </span>
                </Label>
              ))}
            </RadioGroup>
          )}

          {showForm ? (
            <div className="mt-6 rounded-sm border p-5 sm:p-6">
              <p className="mb-5 font-medium">
                {list.length === 0 ? 'Add a delivery address' : 'New address'}
              </p>
              <AddressForm
                submitLabel="Save address"
                offerDefault={list.length > 0}
                onSave={async (input) => {
                  const created = await create.mutateAsync(input);
                  setChosenId(created.id);
                  setAdding(false);
                }}
                onCancel={
                  list.length > 0
                    ? () => {
                        setAdding(false);
                      }
                    : undefined
                }
              />
            </div>
          ) : (
            <Button
              variant="ghost"
              className="mt-4"
              onClick={() => {
                setAdding(true);
              }}
            >
              <Plus aria-hidden />
              Add a new address
            </Button>
          )}
        </section>

        <aside aria-labelledby="order-heading" className="lg:col-span-5">
          <div className="flex flex-col gap-5 rounded-sm bg-card p-6 lg:sticky lg:top-36">
            <h2 id="order-heading" className="type-h3">
              Your order
            </h2>
            <ul role="list" className="grid gap-3 border-t pt-5 text-sm">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4">
                  <span className={i.available ? '' : 'text-warning'}>
                    {i.name} <span className="text-ink-subtle">× {i.quantity}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{formatMoney(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            {cart.data && (
              <div className="flex items-baseline justify-between gap-4 border-t pt-4">
                <span className="font-medium">Total</span>
                <span className="text-xl type-price">{formatMoney(cart.data.subtotal)}</span>
              </div>
            )}
            <p className="text-xs text-ink-subtle">
              There is no online payment yet. Your order starts as pending; the seller marks it paid
              once payment is arranged.
            </p>

            {(problem ?? blocked) && (
              <div role="alert" className="flex gap-2 text-sm text-destructive">
                <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
                <p>
                  {problem?.text ?? 'Some items are no longer available in that quantity.'}{' '}
                  {(problem?.toCart ?? blocked) && (
                    <Link to="/cart" className="font-medium underline underline-offset-4">
                      Update your cart
                    </Link>
                  )}
                </p>
              </div>
            )}
            {retryIn > 0 && (
              <p role="status" className="text-sm text-ink-muted">
                Too many orders in a minute. You can try again in {formatWait(retryIn)}.
              </p>
            )}

            <Button
              size="lg"
              variant="cta"
              disabled={!selected || showForm || blocked || place.isPending || retryIn > 0}
              onClick={() => {
                if (selected) place.mutate(selected.id);
              }}
            >
              {place.isPending && <Loader2 aria-hidden className="animate-spin" />}
              {place.isPending ? 'Placing your order…' : 'Place order'}
            </Button>
            {!selected && !showForm && (
              <p className="text-xs text-ink-subtle">Choose a delivery address first.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="page-wrap py-14" aria-busy="true" aria-label="Loading checkout">
      <Skeleton className="h-12 w-80" />
      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-72 lg:col-span-5" />
      </div>
    </div>
  );
}
