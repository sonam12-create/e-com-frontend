import { Check, X } from 'lucide-react';
import { Link } from 'react-router';

import type { Order } from '@/api/types';
import { AddressLines } from '@/components/address-lines';
import { formatMoney } from '@/lib/money';
import { ORDER_FLOW, STATUS_LABEL, STATUS_NOTE } from '@/lib/orders';
import { cn } from '@/lib/utils';

/** The order's items with the prices paid (snapshots), and the total from the server. */
export function OrderItems({ order }: { order: Order }) {
  return (
    <div>
      <ul role="list" className="border-t">
        {order.items.map((item) => (
          <li
            key={item.productId}
            className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b py-4 text-sm"
          >
            <Link
              to={`/products/${item.productId}`}
              className="font-medium underline-offset-4 hover:underline"
            >
              {item.productName}
            </Link>
            <span className="row-span-2 self-center text-base type-price">
              {formatMoney(item.lineTotal)}
            </span>
            <span className="text-ink-subtle">
              {item.quantity} × {formatMoney(item.unitPrice)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between gap-4 pt-4">
        <span className="font-medium">Total</span>
        <span className="text-xl type-price">{formatMoney(order.totalAmount)}</span>
      </div>
    </div>
  );
}

export function OrderAddress({ order }: { order: Order }) {
  return (
    <section aria-labelledby={`ship-${order.id}`}>
      <h2 id={`ship-${order.id}`} className="type-eyebrow">
        Delivering to
      </h2>
      <div className="mt-3">
        <AddressLines address={order.shippingAddress} />
      </div>
    </section>
  );
}

/** pending → paid → shipped → delivered, with the current step and what it means. */
export function OrderTimeline({ order }: { order: Order }) {
  const cancelled = order.status === 'cancelled';
  const at = cancelled ? -1 : ORDER_FLOW.indexOf(order.status as (typeof ORDER_FLOW)[number]);

  return (
    <section aria-labelledby={`timeline-${order.id}`}>
      <h2 id={`timeline-${order.id}`} className="type-eyebrow">
        Progress
      </h2>
      {cancelled ? (
        <p className="mt-3 flex items-center gap-2 text-sm">
          <span className="grid size-6 place-items-center rounded-full bg-destructive text-destructive-foreground">
            <X aria-hidden className="size-3.5" />
          </span>
          {STATUS_NOTE.cancelled}
        </p>
      ) : (
        <>
          <ol className="mt-4 grid grid-cols-4 gap-2" aria-label="Order progress">
            {ORDER_FLOW.map((step, i) => {
              const done = i <= at;
              return (
                <li
                  key={step}
                  aria-current={i === at ? 'step' : undefined}
                  className="flex flex-col gap-2"
                >
                  <span className={cn('h-1 rounded-full', done ? 'bg-ink' : 'bg-border')} />
                  <span
                    className={cn(
                      'flex items-center gap-1 text-xs',
                      done ? 'font-medium text-ink' : 'text-ink-subtle',
                    )}
                  >
                    {done && <Check aria-hidden className="size-3.5" />}
                    {STATUS_LABEL[step]}
                    <span className="sr-only">{done ? ' (done)' : ' (to come)'}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm text-ink-muted">{STATUS_NOTE[order.status]}</p>
        </>
      )}
    </section>
  );
}
