import type { ForwardStatus, OrderStatus } from '@/api/types';

/** Forward-only lifecycle (handoff 4): pending → paid → shipped → delivered. */
export const ORDER_FLOW = ['pending', 'paid', 'shipped', 'delivered'] as const;

export const ORDER_STATUSES: OrderStatus[] = [...ORDER_FLOW, 'cancelled'];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  paid: 'Paid',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

/** What each status means for the buyer, in plain words. */
export const STATUS_NOTE: Record<OrderStatus, string> = {
  pending: 'Placed. The seller marks it paid once payment is arranged.',
  paid: 'Paid. The seller is getting it ready to ship.',
  shipped: 'On its way to the delivery address.',
  delivered: 'Delivered.',
  cancelled: 'Cancelled. Any stock went back to the seller.',
};

/** Cancel is allowed while pending or paid (the server re-checks). */
export const canCancel = (status: OrderStatus) => status === 'pending' || status === 'paid';

/** Short, readable order reference: the first 8 characters of the UUID. */
export const orderRef = (id: string) => `#${id.slice(0, 8).toUpperCase()}`;

export const isOrderStatus = (v: string | null): v is OrderStatus =>
  v !== null && (ORDER_STATUSES as string[]).includes(v);

/** The one status an order may move to next, or null when it is finished or cancelled. */
export function nextStatus(status: OrderStatus): ForwardStatus | null {
  if (status === 'pending') return 'paid';
  if (status === 'paid') return 'shipped';
  if (status === 'shipped') return 'delivered';
  return null;
}

/** Order ids are UUIDs; accept one pasted with spaces or a leading #. */
export function parseOrderId(raw: string): string | null {
  const v = raw.trim().replace(/^#/, '').toLowerCase();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v) ? v : null;
}
