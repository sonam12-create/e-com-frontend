import { useParams } from 'react-router';

import { OrderView } from '@/components/order-view';

export default function SellerOrderPage() {
  const { id = '' } = useParams();
  return <OrderView id={id} manage back={{ to: '/seller/orders', label: 'Orders to fulfil' }} />;
}
