import { Navigate, Outlet, useLocation } from 'react-router';

import type { RoleName } from '@/api/types';
import { PageSkeleton } from '@/components/page-skeleton';
import { ForbiddenPage } from '@/pages/errors/forbidden-page';

import { useAuth } from './auth-context';
import { loginPath, safeNext } from './paths';

/**
 * Renders child routes only after the start-up refresh settles. Anonymous → login (and back);
 * signed in without any of `roles` → 403 page. UI-only: the server enforces every rule.
 */
export function RequireAuth({ roles }: { roles?: RoleName[] }) {
  const { state } = useAuth();
  const location = useLocation();

  if (state.status === 'loading') return <PageSkeleton />;
  if (state.status === 'anonymous') return <Navigate to={loginPath(location)} replace />;
  if (roles && !roles.some((r) => state.user.roles.includes(r))) return <ForbiddenPage />;
  return <Outlet />;
}

/** Login/register: a signed-in visitor goes straight to `next`. */
export function GuestOnly() {
  const { state } = useAuth();
  const location = useLocation();
  if (state.status === 'loading') return <PageSkeleton />;
  if (state.status === 'authenticated') {
    const next = new URLSearchParams(location.search).get('next');
    return <Navigate to={safeNext(next)} replace />;
  }
  return <Outlet />;
}
