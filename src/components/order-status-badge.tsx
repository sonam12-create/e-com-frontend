import type { OrderStatus } from '@/api/types';
import { STATUS_LABEL } from '@/lib/orders';
import { cn } from '@/lib/utils';

const DOT: Record<OrderStatus, string> = {
  pending: 'bg-ink-subtle',
  paid: 'bg-clay',
  shipped: 'bg-ink',
  delivered: 'bg-success',
  cancelled: 'bg-destructive',
};

/** Status as a small dot + word (never colour alone). */
export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        className,
      )}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', DOT[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}
