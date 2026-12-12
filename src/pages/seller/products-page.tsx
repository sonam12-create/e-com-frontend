/*
  My products: `GET /products?sellerId=<me>` lists ACTIVE products only (handoff 9). Products
  switched off during this visit are kept in a second list so they can be switched back on.
*/
import { Info, Loader2, Pencil, Plus } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';

import type { Product } from '@/api/types';
import { useAuth } from '@/auth/auth-context';
import { Pager } from '@/components/pager';
import { ProductArt } from '@/components/product-art';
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
import { useProducts } from '@/hooks/use-catalogue';
import { useSellerProductMutations, useSwitchedOff } from '@/hooks/use-seller-products';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';

const LIMIT = 20;

export default function SellerProductsPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const products = useProducts({ sellerId: user?.id, page, limit: LIMIT, sort: 'newest' });
  const switchedOff = useSwitchedOff();
  const m = useSellerProductMutations();

  useEffect(() => {
    document.title = 'My products · Bazario';
  }, []);

  const busyId =
    (m.setActive.isPending && m.setActive.variables.id) ||
    (m.remove.isPending && m.remove.variables.id) ||
    null;
  const off = switchedOff.data ?? [];

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-h3">My products</h1>
          <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
            {products.data
              ? `${products.data.meta.total} on sale`
              : products.isPending
                ? 'Loading…'
                : ''}
          </p>
        </div>
        <Button asChild>
          <Link to="/seller/products/new">
            <Plus aria-hidden />
            Add a product
          </Link>
        </Button>
      </div>

      <p className="flex gap-2 rounded-sm bg-card p-4 text-sm text-ink-muted">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
        This list shows products that are on sale. Products you switch off disappear from it; the
        ones you switch off now stay below until you sign out, so you can switch them back on.
      </p>

      {off.length > 0 && (
        <section aria-labelledby="off-heading" className="grid gap-3">
          <h2 id="off-heading" className="type-eyebrow">
            Switched off this visit
          </h2>
          <ul role="list" className="border-t">
            {off.map((p) => (
              <ProductRowItem key={p.id} product={p} busy={busyId === p.id} m={m} />
            ))}
          </ul>
        </section>
      )}

      <section aria-label="On sale" className="grid gap-3">
        {products.isPending ? (
          <div className="grid gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : products.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(products.error)}
          </p>
        ) : products.data.data.length === 0 ? (
          <div className="rounded-sm border border-dashed p-10 text-center">
            <p className="type-h3">Nothing on sale yet</p>
            <p className="mt-2 text-sm text-ink-muted">
              Add your first product: a name, a price in rupees and how many you have.
            </p>
          </div>
        ) : (
          <>
            <ul role="list" aria-label="Products on sale" className="border-t">
              {products.data.data.map((p) => (
                <ProductRowItem key={p.id} product={p} busy={busyId === p.id} m={m} />
              ))}
            </ul>
            <Pager
              page={page}
              limit={LIMIT}
              total={products.data.meta.total}
              label="Product pages"
              onPage={(p) => {
                setParams({ page: String(p) });
              }}
            />
          </>
        )}
      </section>
    </div>
  );
}

function ProductRowItem({
  product: p,
  busy,
  m,
}: {
  product: Product;
  busy: boolean;
  m: ReturnType<typeof useSellerProductMutations>;
}) {
  return (
    <li className="grid grid-cols-[3.5rem_1fr] gap-x-4 gap-y-3 border-b py-4 sm:grid-cols-[3.5rem_1fr_auto]">
      <ProductArt
        name={p.name}
        category={p.category}
        size="sm"
        className="row-span-2 aspect-square rounded-sm sm:row-span-1"
      />
      <div className="min-w-0">
        <Link
          to={`/products/${p.id}`}
          className="line-clamp-1 font-medium underline-offset-4 hover:underline"
        >
          {p.name}
        </Link>
        <p className="mt-1 text-xs text-ink-subtle">
          {p.category.name} · {formatMoney(p.price)} ·{' '}
          <span className={p.stock === 0 ? 'text-destructive' : undefined}>{p.stock} in stock</span>
          {!p.isActive && ' · Switched off'}
        </p>
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-1 sm:col-start-3">
        <Button asChild variant="ghost" size="sm">
          <Link to={`/seller/products/${p.id}/edit`}>
            <Pencil aria-hidden />
            Edit<span className="sr-only"> {p.name}</span>
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => {
            m.setActive.mutate({ id: p.id, isActive: !p.isActive });
          }}
        >
          {busy && <Loader2 aria-hidden className="animate-spin" />}
          {p.isActive ? 'Switch off' : 'Switch on'}
          <span className="sr-only"> {p.name}</span>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" disabled={busy} className="text-destructive">
              Delete<span className="sr-only"> {p.name}</span>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {p.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                It leaves the shop and every cart. Past orders keep their copy. To hide it for a
                while instead, switch it off.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  m.remove.mutate(p);
                }}
              >
                Delete product
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}
