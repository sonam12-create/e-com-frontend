import { OrdersList } from '@/components/orders-list';

/** GET /orders returns every order for admins (handoff 4). */
export default function AdminOrdersPage() {
  return (
    <OrdersList
      title="All orders"
      listLabel="All orders"
      detailPath={(id) => `/admin/orders/${id}`}
    />
  );
}
