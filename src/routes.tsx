import type { RouteObject } from 'react-router';

import { GuestOnly, RequireAuth } from '@/auth/guards';
import { AppShell } from '@/components/layout/app-shell';
import { PageSkeleton } from '@/components/page-skeleton';
import { NotFoundPage } from '@/pages/errors/not-found-page';
import { RouteError } from '@/pages/errors/route-error';

/** Route-level code splitting: every page is its own chunk. */
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await load()).default,
});

const placeholder = page(() => import('@/pages/placeholder-page'));

/** Screens are filled in phase by phase; `handle` labels the phase-0 placeholders. */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <PageSkeleton />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          // Public
          { index: true, lazy: placeholder, handle: { title: 'Hearth & Co.', phase: 1 } },
          { path: 'shop', lazy: placeholder, handle: { title: 'Shop', phase: 1 } },
          { path: 'products/:id', lazy: placeholder, handle: { title: 'Product', phase: 1 } },
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', lazy: placeholder, handle: { title: 'Sign in', phase: 1 } },
              {
                path: 'register',
                lazy: placeholder,
                handle: { title: 'Create an account', phase: 1 },
              },
            ],
          },

          // Customer
          {
            element: <RequireAuth roles={['customer']} />,
            children: [
              { path: 'cart', lazy: placeholder, handle: { title: 'Your cart', phase: 2 } },
              { path: 'checkout', lazy: placeholder, handle: { title: 'Checkout', phase: 2 } },
              {
                path: 'checkout/done/:id',
                lazy: placeholder,
                handle: { title: 'Order placed', phase: 2 },
              },
            ],
          },

          // Any signed-in user
          {
            path: 'account',
            element: <RequireAuth />,
            children: [
              { index: true, lazy: placeholder, handle: { title: 'Profile', phase: 2 } },
              { path: 'addresses', lazy: placeholder, handle: { title: 'Addresses', phase: 2 } },
              { path: 'orders', lazy: placeholder, handle: { title: 'Your orders', phase: 2 } },
              { path: 'orders/:id', lazy: placeholder, handle: { title: 'Order', phase: 2 } },
            ],
          },

          // Seller
          {
            path: 'seller',
            element: <RequireAuth roles={['seller']} />,
            children: [
              { path: 'products', lazy: placeholder, handle: { title: 'My products', phase: 3 } },
              {
                path: 'products/new',
                lazy: placeholder,
                handle: { title: 'Add a product', phase: 3 },
              },
              {
                path: 'products/:id/edit',
                lazy: placeholder,
                handle: { title: 'Edit product', phase: 3 },
              },
              { path: 'fulfilment', lazy: placeholder, handle: { title: 'Fulfilment', phase: 3 } },
            ],
          },

          // Admin
          {
            path: 'admin',
            element: <RequireAuth roles={['admin']} />,
            children: [
              { path: 'users', lazy: placeholder, handle: { title: 'Users', phase: 3 } },
              { path: 'categories', lazy: placeholder, handle: { title: 'Categories', phase: 3 } },
              { path: 'orders', lazy: placeholder, handle: { title: 'All orders', phase: 3 } },
            ],
          },

          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
