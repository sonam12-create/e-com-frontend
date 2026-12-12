import { AreaLayout } from '@/components/layout/area-layout';

export default function AdminLayout() {
  return (
    <AreaLayout
      eyebrow="Admin"
      title="Run the shop"
      label="Admin"
      links={[
        { to: '/admin/users', label: 'Users', end: true },
        { to: '/admin/categories', label: 'Categories', end: true },
        { to: '/admin/orders', label: 'All orders' },
      ]}
    />
  );
}
