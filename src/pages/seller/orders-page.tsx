import { OrdersList } from '@/components/orders-list';

/** The seller's fulfilment queue: every order containing their products (GET /orders/selling). */
export default function SellerOrdersPage() {
  return (
    <OrdersList
      title="Orders to fulfil"
      listLabel="Orders containing your products"
      intro="Every order with at least one of your products, newest first. Open one to mark it paid, shipped or delivered."
      detailPath={(id) => `/seller/orders/${id}`}
      scope="selling"
    />
  );
}
