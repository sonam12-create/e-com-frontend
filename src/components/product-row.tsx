import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import type { ProductListParams } from '@/api/types';
import { useProducts } from '@/hooks/use-catalogue';

import { ProductCard, ProductCardSkeleton } from './product-card';
import { SectionHead } from './section-head';

/**
 * An editorial row of products: section head with a "View all" link, then five cards. Phones
 * scroll it sideways (snap); from lg it is a 5-column grid. Renders nothing when the API has none.
 */
export function ProductRow({
  id,
  eyebrow,
  title,
  subtitle,
  params,
  viewAllTo,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  subtitle?: string | undefined;
  params: ProductListParams;
  viewAllTo: string;
}) {
  const products = useProducts({ limit: 10, ...params });
  if (products.isSuccess && products.data.data.length === 0) return null;

  return (
    <section aria-labelledby={id} className="flex flex-col gap-8">
      <div className="flex items-end justify-between gap-6 border-b pb-6">
        <SectionHead id={id} eyebrow={eyebrow} title={title} subtitle={subtitle} />
        <Link
          to={viewAllTo}
          className="group inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-medium"
          aria-label={`View all: ${title}`}
        >
          View all
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </Link>
      </div>
      <ul
        role="list"
        className="-mx-5 flex snap-x [scrollbar-width:none] gap-4 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-6 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {products.isPending
          ? Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="w-44 shrink-0 snap-start sm:w-52 lg:w-auto">
                <ProductCardSkeleton />
              </li>
            ))
          : products.data?.data.slice(0, 5).map((p) => (
              <li key={p.id} className="flex w-44 shrink-0 snap-start sm:w-52 lg:w-auto">
                <ProductCard product={p} className="w-full" />
              </li>
            ))}
      </ul>
    </section>
  );
}
