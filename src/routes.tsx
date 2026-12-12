import { Navigate, type RouteObject } from 'react-router';

import { GuestOnly, RequireAuth } from '@/auth/guards';
import { AppShell } from '@/components/layout/app-shell';
import { PageSkeleton } from '@/components/page-skeleton';
import { NotFoundPage } from '@/pages/errors/not-found-page';
import { RouteError } from '@/pages/errors/route-error';

/** Route-level code splitting: every page is its own chunk. */
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await load()).default,
});

/** Every screen is lazy-loaded (default export). */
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
                    // Addresses and orders belong to buyers only.
                    element: <RequireAuth roles={['customer']} />,
                    children: [
                      {
                        path: 'addresses',
                        lazy: page(() => import('@/pages/account/addresses-page')),
                      },
                      { path: 'orders', lazy: page(() => import('@/pages/account/orders-page')) },
                      {
                        path: 'orders/:id',
                        lazy: page(() => import('@/pages/account/order-page')),
                      },
                    ],
                  },
                ],
              },
            ],
          },

          // Seller
          {
            path: 'seller',
            element: <RequireAuth roles={['seller']} />,
            children: [
              {
                lazy: page(() => import('@/pages/seller/seller-layout')),
                children: [
                  { index: true, element: <Navigate to="products" replace /> },
                  { path: 'products', lazy: page(() => import('@/pages/seller/products-page')) },
                  {
                    path: 'products/new',
                    lazy: page(() => import('@/pages/seller/new-product-page')),
                  },
                  {
                    path: 'products/:id/edit',
                    lazy: page(() => import('@/pages/seller/edit-product-page')),
                  },
                  { path: 'orders', lazy: page(() => import('@/pages/seller/orders-page')) },
                  { path: 'orders/:id', lazy: page(() => import('@/pages/seller/order-page')) },
                  {
                    path: 'fulfilment',
                    lazy: page(() => import('@/pages/seller/fulfilment-page')),
                  },
                ],
              },
            ],
          },

          // Admin
          {
            path: 'admin',
            element: <RequireAuth roles={['admin']} />,
            children: [
              {
                lazy: page(() => import('@/pages/admin/admin-layout')),
                children: [
                  { index: true, element: <Navigate to="users" replace /> },
                  { path: 'users', lazy: page(() => import('@/pages/admin/users-page')) },
                  {
                    path: 'categories',
                    lazy: page(() => import('@/pages/admin/categories-page')),
                  },
                  { path: 'orders', lazy: page(() => import('@/pages/admin/orders-page')) },
                  { path: 'orders/:id', lazy: page(() => import('@/pages/admin/order-page')) },
                ],
              },
            ],
          },

          { path: 'credits', lazy: page(() => import('@/pages/credits-page')) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
