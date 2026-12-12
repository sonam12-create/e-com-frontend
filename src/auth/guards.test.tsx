import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';

import type { RoleName } from '@/api/types';
import { createQueryClient } from '@/lib/query';
import { makeSession } from '@/test/fixtures';
import { API, server } from '@/test/server';

import { AuthProvider } from './auth-provider';
import { RequireAuth } from './guards';
import { safeNext } from './paths';

function renderAt(path: string, sessionRoles: RoleName[] | null) {
  let refreshCalls = 0;
  server.use(
    http.post(`${API}/auth/refresh`, () => {
      refreshCalls += 1;
      return sessionRoles
        ? HttpResponse.json(makeSession('t', sessionRoles))
        : HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'x' } }, { status: 401 });
    }),
  );
  const router = createMemoryRouter(
    [
      { path: '/login', element: <p>login page</p> },
      {
        element: <RequireAuth roles={['seller']} />,
        children: [{ path: '/seller/products', element: <p>seller area</p> }],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { router, refreshCalls: () => refreshCalls };
}

describe('RequireAuth', () => {
  it('waits for the start-up refresh, then sends anonymous visitors to login with next', async () => {
    const { router, refreshCalls } = renderAt('/seller/products?page=2', null);
    expect(screen.getByRole('status')).toBeInTheDocument(); // skeleton while refresh settles
    expect(await screen.findByText('login page')).toBeInTheDocument();
    expect(router.state.location.search).toBe(
      `?next=${encodeURIComponent('/seller/products?page=2')}`,
    );
    expect(refreshCalls()).toBe(1);
  });

  it('shows the 403 page to a signed-in user without the role', async () => {
    renderAt('/seller/products', ['customer']);
    expect(await screen.findByRole('heading', { name: /don't have access/i })).toBeInTheDocument();
  });

  it('renders the route for a user with any of the roles', async () => {
    renderAt('/seller/products', ['customer', 'seller']);
    expect(await screen.findByText('seller area')).toBeInTheDocument();
  });
});

describe('safeNext', () => {
  it('only allows same-origin paths', () => {
    expect(safeNext('/cart')).toBe('/cart');
    expect(safeNext('//evil.example')).toBe('/');
    expect(safeNext('https://evil.example')).toBe('/');
    expect(safeNext('/\\evil.example')).toBe('/');
    expect(safeNext(null, '/shop')).toBe('/shop');
  });
});
