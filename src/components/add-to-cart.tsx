import { Loader2, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';

import type { Product } from '@/api/types';
import { useAuth } from '@/auth/auth-context';
import { loginPath } from '@/auth/paths';
import { Button } from '@/components/ui/button';
import { useAddToCart } from '@/hooks/use-add-to-cart';

const MAX_PER_LINE = 99;

/**
 * Product page purchase box. Anonymous visitors go to sign in and come back here; signed-in users
 * without the customer role never see the button (the API would answer 403).
 */
export function AddToCart({ product }: { product: Product }) {
  const { state, hasRole } = useAuth();
  const location = useLocation();
  const add = useAddToCart();
  const [quantity, setQuantity] = useState(1);
  const max = Math.min(product.stock, MAX_PER_LINE);
  const soldOut = product.stock === 0;

  if (state.status === 'loading') return <div className="h-11" aria-hidden />;

  if (state.status === 'anonymous') {
    return (
      <Button asChild size="lg" className="w-full sm:w-auto">
        <Link to={loginPath(location)}>
          <ShoppingBag aria-hidden />
          Sign in to buy
        </Link>
      </Button>
    );
  }

  if (!hasRole('customer')) {
    return (
      <p className="text-sm text-muted-foreground">
        Buying needs a customer account. Your account can sell or manage the shop, but not buy.
      </p>
    );
  }

  if (soldOut || !product.isActive) {
    return (
      <Button size="lg" disabled className="w-full sm:w-auto">
        {soldOut ? 'Out of stock' : 'Not on sale'}
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div
        role="group"
        aria-label="Quantity"
        className="inline-flex h-12 w-fit items-center rounded-md border border-input bg-card"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="One fewer"
          disabled={quantity <= 1}
          onClick={() => {
            setQuantity((q) => Math.max(1, q - 1));
          }}
        >
          <Minus aria-hidden />
        </Button>
        <output
          aria-live="polite"
          className="w-10 text-center text-base font-semibold tabular-nums"
        >
          {quantity}
        </output>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="One more"
          disabled={quantity >= max}
          onClick={() => {
            setQuantity((q) => Math.min(max, q + 1));
          }}
        >
          <Plus aria-hidden />
        </Button>
      </div>
      <Button
        size="lg"
        variant="cta"
        className="w-full sm:w-auto sm:min-w-48"
        disabled={add.isPending}
        onClick={() => {
          add.mutate({ productId: product.id, quantity, name: product.name });
        }}
      >
        {add.isPending ? (
          <Loader2 aria-hidden className="animate-spin" />
        ) : (
          <ShoppingBag aria-hidden />
        )}
        Add to cart
      </Button>
    </div>
  );
}
