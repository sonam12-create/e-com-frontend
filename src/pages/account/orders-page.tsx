import { OrdersList } from '@/components/orders-list';

export default function OrdersPage() {
  return (
    <OrdersList
      title="Orders"
      listLabel="Your orders"
      detailPath={(id) => `/account/orders/${id}`}
    />
  );
}
