import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router';

import { OrderAddress, OrderItems } from '@/components/order-details';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrder } from '@/hooks/use-orders';
import { errorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/money';
import { orderRef } from '@/lib/orders';

/** Confirmation after checkout. The order is already cached from the POST response. */
export default function OrderPlacedPage() {
  const { id = '' } = useParams();
  const order = useOrder(id);
  const replayed = (useLocation().state as { replayed?: boolean } | null)?.replayed === true;

  useEffect(() => {
    document.title = 'Order placed · Bazario';
  }, []);

  if (order.isPending) {
    return (
      <div className="page-wrap max-w-3xl py-16">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="mt-8 h-48 w-full" />
      </div>
    );
  }
  if (order.isError) {
    return (
      <div role="alert" className="page-wrap max-w-3xl py-16">
        <h1 className="type-h2">We couldn't load this order</h1>
        <p className="mt-3 text-ink-muted">{errorMessage(order.error)}</p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/account/orders">Your orders</Link>
        </Button>
      </div>
    );
  }

  const o = order.data;
  return (
    <div className="page-wrap max-w-3xl py-12 sm:py-16">
      <p className="flex items-center gap-2 type-eyebrow">
        <CheckCircle2 aria-hidden className="size-4" />
        Order {orderRef(o.id)}
      </p>
      <h1 className="mt-4 type-h1">Thank you. Your order is placed.</h1>
      <p className="mt-4 type-lead">
        {replayed
          ? 'This is the order you already placed: pressing again did not create a second one.'
          : `Placed ${formatDateTime(o.createdAt)}. It is pending until the seller marks it paid; there is no online payment yet.`}
      </p>

      <div className="mt-12 grid gap-10 sm:grid-cols-[1fr_14rem]">
        <OrderItems order={o} />
        <OrderAddress order={o} />
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link to={`/account/orders/${o.id}`}>
            Track this order
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/shop">Keep shopping</Link>
        </Button>
      </div>
    </div>
  );
}
