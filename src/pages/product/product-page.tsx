import { ChevronRight, EyeOff, PackageCheck, Store } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';

import type { Product } from '@/api/types';
import { useAuth } from '@/auth/auth-context';
import { AddToCart } from '@/components/add-to-cart';
import { ProductArt } from '@/components/product-art';
import { ProductCard, ProductGrid } from '@/components/product-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useProduct, useProducts } from '@/hooks/use-catalogue';
import { errorMessage, isApiError } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { NotFoundPage } from '@/pages/errors/not-found-page';

export default function ProductPage() {
  const { id = '' } = useParams();
  const { hasRole } = useAuth();
  const publicQuery = useProduct(id);
  // Inactive products 404 publicly; their seller or an admin may still see them with a token.
  const canSeeInactive = hasRole('seller', 'admin');
  const privateQuery = useProduct(id, {
    withAuth: true,
    enabled: canSeeInactive && isApiError(publicQuery.error, 404),
  });
  const product = publicQuery.data ?? privateQuery.data;

  useEffect(() => {
    if (product) document.title = `${product.name} · Bazario`;
  }, [product]);

  if (product) return <ProductView product={product} />;
  if (publicQuery.isPending || privateQuery.isFetching) return <ProductSkeleton />;

  const error = privateQuery.error ?? publicQuery.error;
  if (isApiError(error, 404) || isApiError(error, 400)) return <NotFoundPage what="product" />;
  return (
    <div className="page-wrap py-16 text-center" role="alert">
      <p className="type-h3">This product didn't load</p>
      <p className="mt-2 text-muted-foreground">{errorMessage(error)}</p>
      <Button
        className="mt-6"
        onClick={() => {
          void publicQuery.refetch();
        }}
      >
        Try loading it again
      </Button>
    </div>
  );
}

function ProductView({ product }: { product: Product }) {
  const related = useProducts({ categoryId: product.category.id, limit: 6 });
  const others = related.data?.data.filter((p) => p.id !== product.id).slice(0, 5) ?? [];
  const shopLink = `/shop?categoryId=${product.category.id}`;

  return (
    <div className="page-wrap py-6 sm:py-10">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-ink-subtle">
          <li>
            <Link className="inline-flex min-h-11 items-center hover:text-ink" to="/shop">
              Shop
            </Link>
            <ChevronRight aria-hidden className="ml-1 inline size-4" />
          </li>
          <li>
            <Link className="inline-flex min-h-11 items-center hover:text-ink" to={shopLink}>
              {product.category.name}
            </Link>
            <ChevronRight aria-hidden className="ml-1 inline size-4" />
          </li>
          <li aria-current="page" className="line-clamp-1 text-foreground">
            {product.name}
          </li>
        </ol>
      </nav>

      {!product.isActive && (
        <p className="mt-4 flex items-center gap-2 rounded-md border border-warning/40 bg-accent px-4 py-3 text-sm">
          <EyeOff aria-hidden className="size-4 shrink-0 text-warning" />
          This product is switched off. Shoppers can't see or buy it until its seller turns it back
          on.
        </p>
      )}

      <div className="mt-4 grid gap-10 lg:grid-cols-12 lg:gap-16">
        <ProductArt
          name={product.name}
          category={product.category}
          size="lg"
          className="aspect-[4/5] rounded-sm lg:sticky lg:top-36 lg:col-span-7"
        />

        <div className="flex flex-col lg:col-span-5 lg:py-6">
          <Link
            to={shopLink}
            className="inline-flex min-h-11 w-fit items-center type-eyebrow underline-offset-4 hover:underline"
          >
            {product.category.name}
          </Link>
          <h1 className="type-h1">{product.name}</h1>
          <p className="mt-6 text-xl type-price">{formatMoney(product.price)}</p>
          <p className="text-xs text-ink-subtle">Price in Indian rupees</p>
          <StockLine stock={product.stock} />

          <div className="mt-6">
            <AddToCart product={product} />
          </div>

          <dl className="mt-8 grid gap-4 border-t pt-6 text-sm">
            <div className="flex gap-3">
              <dt className="sr-only">Seller</dt>
              <Store aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <dd>Listed and sent by an independent seller on Bazario</dd>
            </div>
            <div className="flex gap-3">
              <dt className="sr-only">Stock</dt>
              <PackageCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <dd>Stock is confirmed when you place the order, not when you add to cart.</dd>
            </div>
          </dl>
          <section aria-labelledby="about-heading" className="mt-8 border-t pt-6">
            <h2 id="about-heading" className="type-h3">
              About this product
            </h2>
            <p className="mt-2 max-w-prose whitespace-pre-line text-muted-foreground">
              {product.description.trim() || 'The seller has not written a description yet.'}
            </p>
          </section>
        </div>
      </div>

      {others.length > 0 && (
        <section aria-labelledby="more-heading" className="mt-24 flex flex-col gap-8">
          <div className="flex items-end justify-between gap-4 border-b pb-6">
            <h2 id="more-heading" className="type-h2">
              More in {product.category.name}
            </h2>
            <Link
              to={shopLink}
              className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium underline-offset-4 hover:underline"
            >
              See all of {product.category.name}
            </Link>
          </div>
          <ProductGrid>
            {others.map((p) => (
              <li key={p.id} className="flex">
                <ProductCard product={p} className="w-full" />
              </li>
            ))}
          </ProductGrid>
        </section>
      )}
    </div>
  );
}

function StockLine({ stock }: { stock: number }) {
  if (stock === 0) return <p className="mt-2 font-medium text-destructive">Out of stock</p>;
  if (stock <= 5) return <p className="mt-2 text-warning">Only {stock} left</p>;
  return <p className="mt-2 text-success">In stock</p>;
}

function ProductSkeleton() {
  return (
    <div className="page-wrap py-8 lg:py-12" role="status">
      <span className="sr-only">Loading product</span>
      <Skeleton className="h-5 w-56" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
        <Skeleton className="aspect-[4/3] rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-12 w-4/5" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="mt-8 h-12 w-56" />
        </div>
      </div>
    </div>
  );
}
