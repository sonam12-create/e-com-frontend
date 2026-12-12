import { useAuth } from '@/auth/auth-context';
import { AreaLayout } from '@/components/layout/area-layout';

export default function AccountLayout() {
  const { user, hasRole } = useAuth();
  // Only customers can buy, so only they get Orders and Addresses (admins use Admin → All orders).
  const buyer = hasRole('customer');
  return (
    <AreaLayout
      eyebrow="Your account"
      title={user?.name ?? 'Your account'}
      label="Account"
      links={[
        { to: '/account', label: 'Profile', end: true },
        ...(buyer
          ? [
              { to: '/account/orders', label: 'Orders' },
              { to: '/account/addresses', label: 'Addresses', end: true },
            ]
          : []),
      ]}
    />
  );
}
