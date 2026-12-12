import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useId, useState, type SyntheticEvent } from 'react';
import { useSearchParams } from 'react-router';

import type { Category } from '@/api/types';
import { Pager } from '@/components/pager';
import { ProductCard, ProductCardSkeleton, ProductGrid } from '@/components/product-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useCategories, useProducts } from '@/hooks/use-catalogue';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

import { nextCatalogueParams, readCatalogueParams, SORTS } from './catalogue-params';

type Change = Parameters<typeof nextCatalogueParams>[1];

export default function CataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = readCatalogueParams(searchParams);
  const categories = useCategories();
  const products = useProducts(params);
  const update = (changes: Change) => {
    setSearchParams(nextCatalogueParams(searchParams, changes));
  };

  const activeCategory = categories.data?.data.find((c) => c.id === params.categoryId);
  const title = activeCategory?.name ?? 'Everything in the shop';
  const total = products.data?.meta.total;
  const hasFilters = Boolean(
    params.search ?? params.categoryId ?? params.minPrice ?? params.maxPrice,
  );

  useEffect(() => {
    document.title = `${title} · Bazario`;
  }, [title]);

  const filters = (
    <Filters
      categories={categories.data?.data}
      categoriesLoading={categories.isPending}
      activeCategoryId={params.categoryId}
      minPrice={params.minPrice}
      maxPrice={params.maxPrice}
      onChange={update}
    />
  );

  return (
    <div className="page-wrap py-10 sm:py-14">
      <header className="flex flex-col gap-3 border-b pb-8">
        <p className="type-eyebrow">The catalogue</p>
        <h1 className="type-h1">{title}</h1>
        <p className="text-sm text-ink-muted" aria-live="polite">
          {total === undefined
            ? 'Loading products…'
            : `${total} ${total === 1 ? 'product' : 'products'}${params.search ? ` matching “${params.search}”` : ''}`}
        </p>
      </header>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="catalogue-sort">Sort by</Label>
          <Select
            value={params.sort ?? 'newest'}
            onValueChange={(sort) => {
              update({ sort });
            }}
          >
            <SelectTrigger id="catalogue-sort" className="w-52 bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="lg:hidden">
              <SlidersHorizontal aria-hidden />
              Filter products
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-full max-w-sm overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Filter products</SheetTitle>
            </SheetHeader>
            <div className="px-4 pb-8">{filters}</div>
          </SheetContent>
        </Sheet>
        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setSearchParams(new URLSearchParams());
            }}
          >
            <X aria-hidden />
            Clear filters
          </Button>
        )}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-12">
        <aside aria-label="Filters" className="hidden self-start lg:sticky lg:top-36 lg:block">
          {filters}
        </aside>

        <section aria-label="Products" aria-busy={products.isFetching}>
          {products.isError ? (
            <div role="alert" className="rounded-lg border bg-card p-8 text-center">
              <p className="font-medium">{errorMessage(products.error)}</p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => {
                  void products.refetch();
                }}
              >
                Try loading the products again
              </Button>
            </div>
          ) : products.isPending ? (
            <ProductGrid>
              {Array.from({ length: 8 }, (_, i) => (
                <li key={i}>
                  <ProductCardSkeleton />
                </li>
              ))}
            </ProductGrid>
          ) : products.data.data.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-card p-10 text-center">
              <p className="type-h3">Nothing matches these filters</p>
              <p className="mt-2 text-muted-foreground">
                Try a shorter search, another category or a wider price range.
              </p>
              <Button
                className="mt-6"
                onClick={() => {
                  setSearchParams(new URLSearchParams());
                }}
              >
                See every product
              </Button>
            </div>
          ) : (
            <>
              <ProductGrid
                className={cn('transition-opacity', products.isPlaceholderData && 'opacity-60')}
              >
                {products.data.data.map((p) => (
                  <li key={p.id} className="flex">
                    <ProductCard product={p} className="w-full" />
                  </li>
                ))}
              </ProductGrid>
              <Pager
                page={products.data.meta.page}
                limit={products.data.meta.limit}
                total={products.data.meta.total}
                label="Product pages"
                onPage={(page) => {
                  update({ page: String(page) });
                  window.scrollTo({ top: 0 });
                }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Filters({
  categories,
  categoriesLoading,
  activeCategoryId,
  minPrice,
  maxPrice,
  onChange,
}: {
  categories: Category[] | undefined;
  categoriesLoading: boolean;
  activeCategoryId: string | undefined;
  minPrice: string | undefined;
  maxPrice: string | undefined;
  onChange: (changes: Change) => void;
}) {
  return (
    <div className="flex flex-col gap-8">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Category</legend>
        {categoriesLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        ) : (
          <ul className="flex flex-col">
            {[{ id: undefined, name: 'All categories' }, ...(categories ?? [])].map((c) => {
              const active = c.id === activeCategoryId;
              return (
                <li key={c.id ?? 'all'}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      onChange({ categoryId: c.id });
                    }}
                    className={cn(
                      'flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm transition-colors hover:bg-accent',
                      active && 'bg-secondary font-semibold text-foreground',
                    )}
                  >
                    {c.name}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>
      <PriceFilter
        key={`${minPrice ?? ''}-${maxPrice ?? ''}`}
        minPrice={minPrice}
        maxPrice={maxPrice}
        onApply={(min, max) => {
          onChange({ minPrice: min, maxPrice: max });
        }}
      />
    </div>
  );
}

const MONEY = /^\d{1,10}(\.\d{1,2})?$/;

function PriceFilter({
  minPrice,
  maxPrice,
  onApply,
}: {
  minPrice: string | undefined;
  maxPrice: string | undefined;
  onApply: (min: string | undefined, max: string | undefined) => void;
}) {
  const [min, setMin] = useState(minPrice ?? '');
  const [max, setMax] = useState(maxPrice ?? '');
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const lo = min.trim();
    const hi = max.trim();
    if ((lo && !MONEY.test(lo)) || (hi && !MONEY.test(hi))) {
      setError('Write prices as numbers, like 499 or 499.50.');
      return;
    }
    if (lo && hi && Number(lo) > Number(hi)) {
      setError('The lowest price has to be below the highest.');
      return;
    }
    setError(null);
    onApply(lo || undefined, hi || undefined);
  };

  return (
    <form onSubmit={submit} noValidate>
      <fieldset aria-describedby={error ? errorId : undefined}>
        <legend className="mb-2 text-sm font-semibold">Price (₹)</legend>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="price-min" className="text-xs text-muted-foreground">
              From
            </Label>
            <Input
              id="price-min"
              inputMode="decimal"
              value={min}
              placeholder="0"
              aria-invalid={Boolean(error)}
              className="bg-card"
              onChange={(e) => {
                setMin(e.target.value);
              }}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="price-max" className="text-xs text-muted-foreground">
              To
            </Label>
            <Input
              id="price-max"
              inputMode="decimal"
              value={max}
              placeholder="Any"
              aria-invalid={Boolean(error)}
              className="bg-card"
              onChange={(e) => {
                setMax(e.target.value);
              }}
            />
          </div>
        </div>
        {error && (
          <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {(minPrice ?? maxPrice) && !error && (
          <p className="mt-2 text-sm text-muted-foreground">
            Showing {minPrice ? `from ${formatMoney(minPrice)}` : ''}
            {minPrice && maxPrice ? ' ' : ''}
            {maxPrice ? `up to ${formatMoney(maxPrice)}` : ''}
          </p>
        )}
        <Button type="submit" variant="outline" className="mt-3 w-full">
          Apply price range
        </Button>
      </fieldset>
    </form>
  );
}
