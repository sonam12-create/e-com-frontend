import { Link } from 'react-router';

import type { Product } from '@/api/types';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

import { ProductArt } from './product-art';

/**
 * Editorial product tile for every grid and row: art, name, category, price, stock note.
 * "Stretched link": the link is the product name and its ::after covers the whole card, so the
 * card is one click target while the link's accessible name stays the name shoppers see.
 */
export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const soldOut = product.stock === 0;
  return (
    <div className={cn('group relative flex flex-col', className)}>
      <div className="overflow-hidden rounded-sm">
        <ProductArt
          name={product.name}
          category={product.category}
          className={cn(
            'aspect-[4/5] transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]',
            soldOut && 'grayscale',
          )}
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 pt-3">
        <h3 className="line-clamp-2 font-sans text-sm leading-snug font-medium tracking-normal">
          <Link
            to={`/products/${product.id}`}
            className="underline-offset-4 group-hover:underline after:absolute after:inset-0 after:rounded-sm focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
          >
            {product.name}
          </Link>
        </h3>
        <p className="text-xs text-ink-subtle">{product.category.name}</p>
        <p className="mt-auto pt-1 text-sm type-price">{formatMoney(product.price)}</p>
        {soldOut ? (
          <p className="text-xs text-destructive">Out of stock</p>
        ) : product.stock <= 5 ? (
          <p className="text-xs text-warning">Only {product.stock} left</p>
        ) : (
          <p className="text-xs text-ink-subtle">In stock</p>
        )}
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col">
      <Skeleton className="aspect-[4/5] rounded-sm" />
      <div className="space-y-2 pt-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="mt-3 h-5 w-20" />
      </div>
    </div>
  );
}

/** Dense grid: 2 columns on phones up to 5 on wide screens. */
export function ProductGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <ul
      role="list"
      className={cn(
        'grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5',
        className,
      )}
    >
      {children}
    </ul>
  );
}
