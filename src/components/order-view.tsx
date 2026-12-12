import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';

import type { Order } from '@/api/types';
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
import { useCancelOrder, useOrder, useSetOrderStatus } from '@/hooks/use-orders';
import { errorMessage, isApiError } from '@/lib/errors';
import { formatDateTime } from '@/lib/money';
import { canCancel, nextStatus, orderRef, STATUS_LABEL } from '@/lib/orders';

/**
 * One order: status, progress, items, address. `manage` adds the forward status action (sellers
 * of an item, admins). Cancel shows for the order's owner and for admins while pending/paid.
 */
export function OrderView({
  id,
  back,
  manage = false,
}: {
  id: string;
  back?: { to: string; label: string };
  manage?: boolean;
}) {
  const order = useOrder(id);

  useEffect(() => {
    document.title = order.data ? `Order ${orderRef(order.data.id)} · Bazario` : 'Order · Bazario';
  }, [order.data]);

  const backLink = back && (
    <Link
      to={back.to}
      className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {back.label}
    </Link>
  );

  if (order.isPending) {
    return (
      <div className="grid gap-6" aria-busy="true">
        {backLink}
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (order.isError) {
    const missing = isApiError(order.error, 404);
    return (
      <div role="alert" className="grid gap-4">
        {backLink}
        <h1 className="type-h3">{missing ? 'Order not found' : "This order didn't load"}</h1>
        <p className="text-sm text-ink-muted">
          {missing
            ? 'There is no order with this number that you can see. Check the number, or the account you are signed in with.'
            : errorMessage(order.error)}
        </p>
      </div>
    );
  }

  return <OrderBody order={order.data} backLink={backLink} manage={manage} />;
}

function OrderBody({
  order: o,
  backLink,
  manage,
}: {
  order: Order;
  backLink: React.ReactNode;
  manage: boolean;
}) {
  const { user, hasRole } = useAuth();
  const cancel = useCancelOrder();
  const advance = useSetOrderStatus();
  const next = nextStatus(o.status);
  const mayCancel = canCancel(o.status) && (o.userId === user?.id || hasRole('admin'));

  return (
    <div className="grid gap-10">
      <div>
        {backLink}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="type-h2">Order {orderRef(o.id)}</h1>
            <p className="mt-2 text-sm text-ink-muted">Placed {formatDateTime(o.createdAt)}</p>
          </div>
          <OrderStatusBadge status={o.status} className="text-sm" />
        </div>
      </div>

      <OrderTimeline order={o} />

      {manage && next && (
        <div className="flex flex-wrap items-center gap-4 rounded-sm bg-card p-5">
          <p className="flex-1 text-sm text-ink-muted">
            Next step: mark this order <strong className="text-ink">{STATUS_LABEL[next]}</strong>.
            Orders only move forward.
          </p>
          <Button
            disabled={advance.isPending}
            onClick={() => {
              advance.mutate({ id: o.id, status: next });
            }}
          >
            {advance.isPending ? (
              <Loader2 aria-hidden className="animate-spin" />
            ) : (
              <ArrowRight aria-hidden />
            )}
            Mark as {STATUS_LABEL[next].toLowerCase()}
          </Button>
        </div>
      )}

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
          <p className="text-sm text-ink-subtle">Orders can be cancelled until they ship.</p>
        </div>
      )}
    </div>
  );
}
