import { ArrowLeft, Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';

import { useAuth } from '@/auth/auth-context';
import { OrderAddress, OrderItems, OrderTimeline } from '@/components/order-details';
import { OrderStatusBadge } from '@/components/order-status-badge';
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
import { useCancelOrder, useOrder } from '@/hooks/use-orders';
import { errorMessage, isApiError } from '@/lib/errors';
import { formatDateTime } from '@/lib/money';
import { canCancel, orderRef } from '@/lib/orders';

export default function OrderPage() {
  const { id = '' } = useParams();
  const order = useOrder(id);
  const cancel = useCancelOrder();
  const { user, hasRole } = useAuth();

  useEffect(() => {
    document.title = order.data ? `Order ${orderRef(order.data.id)} · Bazario` : 'Order · Bazario';
  }, [order.data]);

  const back = (
    <Link
      to="/account/orders"
      className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-4" />
      All orders
    </Link>
  );

  if (order.isPending) {
    return (
      <div className="grid gap-6">
        {back}
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (order.isError) {
    return (
      <div role="alert" className="grid gap-4">
        {back}
        <h1 className="type-h3">
          {isApiError(order.error, 404) ? 'Order not found' : "This order didn't load"}
        </h1>
        <p className="text-sm text-ink-muted">
          {isApiError(order.error, 404)
            ? 'It may belong to another account, or the link is wrong.'
            : errorMessage(order.error)}
        </p>
      </div>
    );
  }

  const o = order.data;
  const mayCancel = canCancel(o.status) && (o.userId === user?.id || hasRole('admin'));

  return (
    <div className="grid gap-10">
      <div>
        {back}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="type-h2">Order {orderRef(o.id)}</h1>
            <p className="mt-2 text-sm text-ink-muted">Placed {formatDateTime(o.createdAt)}</p>
          </div>
          <OrderStatusBadge status={o.status} className="text-sm" />
        </div>
      </div>

      <OrderTimeline order={o} />

      <div className="grid gap-10 md:grid-cols-[1fr_14rem]">
        <section aria-labelledby="items-heading">
          <h2 id="items-heading" className="mb-3 type-eyebrow">
            Items
          </h2>
          <OrderItems order={o} />
        </section>
        <OrderAddress order={o} />
      </div>

      {mayCancel && (
        <div className="flex flex-wrap items-center gap-4 border-t pt-6">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" disabled={cancel.isPending}>
                {cancel.isPending && <Loader2 aria-hidden className="animate-spin" />}
                Cancel order
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel order {orderRef(o.id)}?</AlertDialogTitle>
                <AlertDialogDescription>
                  The order stops here and its stock goes back to the sellers. This can't be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep order</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    cancel.mutate(o.id);
                  }}
                >
                  Cancel order
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <p className="text-sm text-ink-subtle">You can cancel until the order ships.</p>
        </div>
      )}
    </div>
  );
}
