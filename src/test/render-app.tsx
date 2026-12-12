import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import type { RoleName } from '@/api/types';
import { AuthProvider } from '@/auth/auth-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { createQueryClient } from '@/lib/query';
import { routes } from '@/routes';

import { makeSession } from './fixtures';
import { API, server } from './server';

/** Renders the real app routes at `path`, signed in with `roles` (or anonymous for null). */
export function renderApp(path: string, roles: RoleName[] | null = null) {
  server.use(
    http.post(`${API}/auth/refresh`, () =>
      roles
        ? HttpResponse.json(makeSession('access-test', roles))
        : HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'x' } }, { status: 401 }),
    ),
    http.get(`${API}/cart`, () =>
      HttpResponse.json({ id: 'c', items: [], itemCount: 0, subtotal: '0.00' }),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { router, ...utils };
}
