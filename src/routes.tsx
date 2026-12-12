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
          { index: true, lazy: page(() => import('@/pages/home/home-page')) },
          { path: 'shop', lazy: page(() => import('@/pages/shop/catalogue-page')) },
          { path: 'products/:id', lazy: page(() => import('@/pages/product/product-page')) },
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', lazy: page(() => import('@/pages/auth/login-page')) },
              { path: 'register', lazy: page(() => import('@/pages/auth/register-page')) },
            ],
          },

          // Customer
          {
            element: <RequireAuth roles={['customer']} />,
            children: [
              { path: 'cart', lazy: page(() => import('@/pages/cart/cart-page')) },
              { path: 'checkout', lazy: page(() => import('@/pages/checkout/checkout-page')) },
              {
                path: 'checkout/done/:id',
                lazy: page(() => import('@/pages/checkout/order-placed-page')),
              },
            ],
          },

          // Any signed-in user
          {
            path: 'account',
            element: <RequireAuth />,
            children: [
              {
                lazy: page(() => import('@/pages/account/account-layout')),
                children: [
                  { index: true, lazy: page(() => import('@/pages/account/profile-page')) },
                  {
                    path: 'addresses',
                    lazy: page(() => import('@/pages/account/addresses-page')),
                  },
                  { path: 'orders', lazy: page(() => import('@/pages/account/orders-page')) },
                  { path: 'orders/:id', lazy: page(() => import('@/pages/account/order-page')) },
                ],
              },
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

          { path: 'credits', lazy: page(() => import('@/pages/credits-page')) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
