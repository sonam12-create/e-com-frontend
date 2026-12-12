import { useParams } from 'react-router';

import { OrderView } from '@/components/order-view';

export default function OrderPage() {
  const { id = '' } = useParams();
  return <OrderView id={id} back={{ to: '/account/orders', label: 'All orders' }} />;
}
