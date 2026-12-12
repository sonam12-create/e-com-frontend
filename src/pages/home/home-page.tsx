/*
  Home: an editorial landing page. A full-height opening (display headline, live counts, one
  photograph), a photo-led category feature with a numbered index of every category, new arrivals,
  a "how it works" spread, the under-₹200 edit, one category row and a dark closing band for
  sellers. Every number comes from the API; nothing is invented (no fake discounts, ratings or
  delivery promises). Photographs set a mood for a category, never stand in for a product.
*/
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';

import type { Category } from '@/api/types';
import { Photo } from '@/components/photo';
import { ProductRow } from '@/components/product-row';
import { SectionHead } from '@/components/section-head';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCategories, useProducts } from '@/hooks/use-catalogue';
import { photos, type Photo as PhotoData } from '@/lib/photos';
import { cn } from '@/lib/utils';

export const MAIN_ACTION = 'Shop all products';
const UNDER = '200';

/** Category features: a photograph per category slug, shown when the catalogue has it. */
const FEATURES: { slug: string; photo: PhotoData }[] = [
  { slug: 'home-kitchen', photo: photos.kitchen },
  { slug: 'clothing', photo: photos.clothing },
  { slug: 'books', photo: photos.books },
  { slug: 'electronics', photo: photos.electronics },
];

const STEPS = [
  {
    title: 'One cart, many sellers',
    body: 'Add from any seller and check out once. Each order shows who it came from.',
  },
  {
    title: 'Stock checked at checkout',
    body: 'Quantities are confirmed when you place the order, so nothing is sold twice.',
  },
  {
    title: 'Cancel before it ships',
    body: 'Changed your mind? Cancel while an order is pending or paid.',
  },
  { title: 'Prices in rupees', body: 'Every price is in Indian rupees (₹), as the seller set it.' },
];

export default function HomePage() {
  const categories = useCategories();
  const all = useProducts({ limit: 1 });
  const cheap = useProducts({ maxPrice: UNDER, limit: 1 });
  const list = categories.data?.data;
  const electronics = list?.find((c) => c.slug === 'electronics');

  useEffect(() => {
    document.title = 'Bazario · Independent sellers, one cart';
  }, []);

  return (
    <>
      <Hero total={all.data?.meta.total} categoryCount={list?.length} />
      <div className="page-wrap flex flex-col gap-20 py-16 sm:gap-28 sm:py-24">
        <CategoryFeature categories={list} loading={categories.isPending} />
        <ProductRow
          id="row-new"
          eyebrow="Just listed"
          title="New arrivals"
          params={{ sort: 'newest' }}
          viewAllTo="/shop"
        />
        <HowItWorks />
        <ProductRow
          id="row-under"
          eyebrow="The ₹200 edit"
          title={`Under ₹${UNDER}`}
          subtitle={
            cheap.data ? `${cheap.data.meta.total} products at ₹${UNDER} or less` : undefined
          }
          params={{ maxPrice: UNDER, sort: 'price_desc' }}
          viewAllTo={`/shop?maxPrice=${UNDER}&sort=price_desc`}
        />
        {electronics && (
          <ProductRow
            id="row-electronics"
            eyebrow="Department"
            title={electronics.name}
            params={{ categoryId: electronics.id, sort: 'newest' }}
            viewAllTo={`/shop?categoryId=${electronics.id}`}
          />
        )}
      </div>
      <SellerBand />
    </>
  );
}

function Hero({
  total,
  categoryCount,
}: {
  total: number | undefined;
  categoryCount: number | undefined;
}) {
  return (
    <section aria-labelledby="hero-heading" className="border-b">
      <div className="page-wrap grid gap-10 py-10 sm:py-14 lg:min-h-[calc(100dvh-7.5rem)] lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-16">
        <div className="flex flex-col gap-6 lg:col-span-7">
          <p className="type-eyebrow">An independent marketplace</p>
          <h1 id="hero-heading" className="type-display">
            Independent sellers, <em className="text-clay">one</em> considered cart.
          </h1>
          <p className="max-w-xl type-lead">
            {total === undefined
              ? 'Products from independent sellers'
              : `Shop ${total.toLocaleString('en-IN')} products from independent sellers`}
            {categoryCount ? ` across ${categoryCount} categories` : ''}, check out once, and pay in
            rupees.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
            <Button asChild size="lg">
              <Link to="/shop">
                {MAIN_ACTION}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Link
              to="/register?role=seller"
              className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-border underline-offset-[6px] transition-colors hover:decoration-ink"
            >
              Sell on Bazario
            </Link>
          </div>
        </div>
        <figure className="lg:col-span-5">
          <div className="aspect-[4/5] overflow-hidden rounded-sm bg-paper-sunk sm:aspect-[16/10] lg:aspect-[4/5]">
            <Photo
              photo={photos.hero}
              sizes="(min-width: 1024px) 40vw, 100vw"
              priority
              className="motion-safe:animate-in motion-safe:duration-700 motion-safe:fade-in"
            />
          </div>
        </figure>
      </div>
    </section>
  );
}

/** Four photographed departments, then a numbered index of every category. */
function CategoryFeature({
  categories,
  loading,
}: {
  categories: Category[] | undefined;
  loading: boolean;
}) {
  const featured = FEATURES.flatMap((f) => {
    const c = categories?.find((x) => x.slug === f.slug);
    return c ? [{ category: c, photo: f.photo }] : [];
  });

  return (
    <section aria-labelledby="categories-heading" className="flex flex-col gap-10">
      <SectionHead id="categories-heading" eyebrow="The departments" title="Shop by category" />
      {featured.length > 0 && (
        <ul role="list" className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          {featured.map(({ category, photo }, i) => (
            <li key={category.id} className={cn(i % 2 === 1 && 'lg:mt-12')}>
              <Link
                to={`/shop?categoryId=${category.id}`}
                aria-label={`${category.name}, browse the department`}
                className="group block"
              >
                <div className="aspect-[4/5] overflow-hidden rounded-sm bg-paper-sunk">
                  <Photo
                    photo={photo}
                    sizes="(min-width: 1024px) 22vw, 45vw"
                    className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-3 flex items-center justify-between gap-2 type-h3">
                  {category.name}
                  <ArrowUpRight
                    aria-hidden
                    className="size-5 shrink-0 text-ink-subtle transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                  />
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ol
        role="list"
        aria-label="Every category"
        className="grid border-t sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3"
      >
        {loading
          ? Array.from({ length: 9 }, (_, i) => (
              <li key={i} className="border-b py-4">
                <Skeleton className="h-5 w-40" />
              </li>
            ))
          : categories?.map((c, i) => (
              <li key={c.id} className="border-b">
                <Link
                  to={`/shop?categoryId=${c.id}`}
                  className="group flex min-h-14 items-baseline gap-4 py-3"
                >
                  <span aria-hidden className="w-6 text-xs text-ink-subtle tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-lg text-ink-muted transition-colors group-hover:text-ink">
                    {c.name}
                  </span>
                </Link>
              </li>
            ))}
      </ol>
    </section>
  );
}

/** How the shop works, stated as facts the API enforces, beside one photograph. */
function HowItWorks() {
  return (
    <section
      aria-labelledby="how-heading"
      className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-16"
    >
      <div className="aspect-[3/2] overflow-hidden rounded-sm bg-paper-sunk lg:col-span-6">
        <Photo photo={photos.office} sizes="(min-width: 1024px) 45vw, 100vw" />
      </div>
      <div className="lg:col-span-6">
        <SectionHead id="how-heading" eyebrow="How it works" title="Simple, and on the record." />
        <ol role="list" className="mt-8 border-t">
          {STEPS.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2.5rem_1fr] gap-x-2 border-b py-5">
              <span aria-hidden className="pt-1 text-xs text-ink-subtle tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="font-medium">{s.title}</p>
                <p className="mt-1 text-sm text-ink-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function SellerBand() {
  return (
    <section aria-labelledby="sell-heading" className="night">
      <div className="page-wrap grid gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:items-center lg:gap-16">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <p className="type-eyebrow">For sellers</p>
          <h2 id="sell-heading" className="type-h1">
            Have something worth selling?
          </h2>
          <p className="max-w-lg type-lead">
            Open a seller account, list products with a price and stock, and mark each order paid,
            shipped and delivered.
          </p>
          <div className="pt-2">
            <Button asChild size="lg">
              <Link to="/register?role=seller">
                Start selling
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
        <div className="hidden aspect-[4/5] overflow-hidden rounded-sm lg:col-span-4 lg:col-start-9 lg:block">
          <Photo photo={photos.texture} sizes="30vw" />
        </div>
      </div>
    </section>
  );
}
