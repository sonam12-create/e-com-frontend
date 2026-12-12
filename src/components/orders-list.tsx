import { ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';

import type { Order } from '@/api/types';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { Pager } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrders, type OrdersScope } from '@/hooks/use-orders';
import { errorMessage } from '@/lib/errors';
import { formatDate, formatMoney } from '@/lib/money';
import { isOrderStatus, ORDER_STATUSES, orderRef, STATUS_LABEL } from '@/lib/orders';
import { cn } from '@/lib/utils';

const LIMIT = 10;

/** An order list with status chips and pages in the URL. Rows open `detailPath(id)`. */
export function OrdersList({
  title,
  listLabel,
  detailPath,
  scope = 'mine',
  intro,
}: {
  title: string;
  listLabel: string;
  detailPath: (id: string) => string;
  scope?: OrdersScope;
  intro?: string;
}) {
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get('status');
  const status = isOrderStatus(rawStatus) ? rawStatus : undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const orders = useOrders({ page, limit: LIMIT, ...(status && { status }) }, scope);
  const selling = scope === 'selling';

  useEffect(() => {
    document.title = `${title} · Bazario`;
  }, [title]);

  const setFilter = (next: string | undefined) => {
    const p = new URLSearchParams();
    if (next) p.set('status', next);
    setParams(p);
  };

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="type-h3">{title}</h1>
        {intro && <p className="mt-2 max-w-prose text-sm text-ink-muted">{intro}</p>}
        <nav aria-label="Filter by status" className="mt-5 flex flex-wrap gap-2">
          {[undefined, ...ORDER_STATUSES].map((s) => (
            <button
              key={s ?? 'all'}
              type="button"
              aria-pressed={status === s}
              onClick={() => {
                setFilter(s);
              }}
              className={cn(
                'inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors',
                status === s
                  ? 'border-ink bg-ink text-primary-foreground'
                  : 'text-ink-muted hover:border-ink hover:text-ink',
              )}
            >
              {s ? STATUS_LABEL[s] : 'All'}
            </button>
          ))}
        </nav>
      </div>

      {orders.isPending ? (
        <div className="grid gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : orders.isError ? (
        <div role="alert">
          <p className="text-sm text-destructive">{errorMessage(orders.error)}</p>
          <Button variant="outline" className="mt-4" onClick={() => void orders.refetch()}>
            Try again
          </Button>
        </div>
      ) : orders.data.data.length === 0 ? (
        <div className="rounded-sm border border-dashed p-10 text-center">
          <p className="type-h3">
            {status ? `No ${STATUS_LABEL[status].toLowerCase()} orders` : 'No orders yet'}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            {status
              ? 'Try another status.'
              : selling
                ? 'When someone buys one of your products, the order shows up here.'
                : 'When you place an order, it shows up here.'}
          </p>
          {!status && !selling && (
            <Button asChild className="mt-6">
              <Link to="/shop">Browse the shop</Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <ul role="list" aria-label={listLabel} className="border-t">
            {orders.data.data.map((o) => (
              <OrderRow key={o.id} order={o} to={detailPath(o.id)} />
            ))}
          </ul>
          <Pager
            page={page}
            limit={LIMIT}
            total={orders.data.meta.total}
            label="Order pages"
            onPage={(p) => {
              const next = new URLSearchParams(params);
              next.set('page', String(p));
              setParams(next);
            }}
          />
        </>
      )}
    </div>
  );
}

function OrderRow({ order, to }: { order: Order; to: string }) {
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  const first = order.items[0]?.productName ?? '';
  const more = order.items.length - 1;
  return (
    <li className="border-b">
      <Link
        to={to}
        className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-5 sm:grid-cols-[8rem_1fr_auto_auto]"
      >
        <span className="text-sm font-medium tabular-nums">{orderRef(order.id)}</span>
        <span className="row-start-2 min-w-0 text-sm text-ink-muted sm:col-start-2 sm:row-start-1">
          <span className="line-clamp-1">
            {first}
            {more > 0 && ` and ${more} more`}
          </span>
          <span className="text-xs text-ink-subtle">
            {formatDate(order.createdAt)} · {count} {count === 1 ? 'item' : 'items'}
          </span>
        </span>
        <span className="col-start-2 row-start-1 justify-self-end sm:col-start-3">
          <OrderStatusBadge status={order.status} />
        </span>
        <span className="col-start-2 row-start-2 flex items-center justify-end gap-2 sm:col-start-4 sm:row-start-1">
          <span className="type-price">{formatMoney(order.totalAmount)}</span>
          <ChevronRight
            aria-hidden
            className="size-4 text-ink-subtle transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </Link>
    </li>
  );
}
