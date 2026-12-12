import { useParams } from 'react-router';

import { OrderView } from '@/components/order-view';

export default function AdminOrderPage() {
  const { id = '' } = useParams();
  return <OrderView id={id} manage back={{ to: '/admin/orders', label: 'All orders' }} />;
}
