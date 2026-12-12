import { AreaLayout } from '@/components/layout/area-layout';

export default function SellerLayout() {
  return (
    <AreaLayout
      eyebrow="Selling on Bazario"
      title="Your shop"
      label="Selling"
      links={[
        { to: '/seller/products', label: 'My products', end: true },
        { to: '/seller/products/new', label: 'Add a product', end: true },
        { to: '/seller/fulfilment', label: 'Fulfil an order', end: true },
      ]}
    />
  );
}
