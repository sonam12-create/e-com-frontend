import { Navigate, useSearchParams } from 'react-router';

import { parseOrderId } from '@/lib/orders';

/** Old address (order-number box): `/seller/fulfilment?order=<id>` now opens the order itself. */
export default function FulfilmentRedirect() {
  const [params] = useSearchParams();
  const id = parseOrderId(params.get('order') ?? '');
  return <Navigate to={id ? `/seller/orders/${id}` : '/seller/orders'} replace />;
}
