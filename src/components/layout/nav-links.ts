import {
  ClipboardList,
  MapPin,
  Package,
  PackagePlus,
  ShieldCheck,
  Tags,
  Truck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { useAuth } from '@/auth/auth-context';

export interface NavLinkItem {
  to: string;
  label: string;
  icon: LucideIcon;
}
export interface NavGroup {
  label: string;
  links: NavLinkItem[];
}

/** Account links grouped by role. UI only: every page re-checks on the server. */
export function useAccountLinks(): NavGroup[] {
  const { hasRole, user } = useAuth();
  if (!user) return [];
  const groups: NavGroup[] = [
    {
      label: 'Your account',
      links: [
        { to: '/account', label: 'Profile', icon: UserRound },
        // Only customers can buy, so only they have addresses and orders of their own.
        ...(hasRole('customer')
          ? [
              { to: '/account/addresses', label: 'Addresses', icon: MapPin },
              { to: '/account/orders', label: 'Orders', icon: ClipboardList },
            ]
          : []),
      ],
    },
  ];
  if (hasRole('seller')) {
    groups.push({
      label: 'Selling',
      links: [
        { to: '/seller/products', label: 'My products', icon: Package },
        { to: '/seller/products/new', label: 'Add a product', icon: PackagePlus },
        { to: '/seller/fulfilment', label: 'Fulfil an order', icon: Truck },
      ],
    });
  }
  if (hasRole('admin')) {
    groups.push({
      label: 'Admin',
      links: [
        { to: '/admin/users', label: 'Users', icon: Users },
        { to: '/admin/categories', label: 'Categories', icon: Tags },
        { to: '/admin/orders', label: 'All orders', icon: ShieldCheck },
      ],
    });
  }
  return groups;
}
