import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { logout as apiLogout, onSessionChange, refreshSession } from '@/api/client';
import { authApi } from '@/api/endpoints';
import type { RoleName, Session, User } from '@/api/types';
import { PRIVATE_ROOTS } from '@/lib/query';

import { AuthContext, type AuthContextValue, type AuthState } from './auth-context';

/**
 * Restores the session once on start (`POST /auth/refresh`), then mirrors the client's session.
 * Protected routes wait for `status !== 'loading'` (see guards.tsx).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null });
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    const apply = (session: Session | null) => {
      const nextId = session?.user.id ?? null;
      if (userIdRef.current !== nextId) {
        // Different user (or signed out): drop everything that belonged to the previous one.
        queryClient.removeQueries({
          predicate: (q) => PRIVATE_ROOTS.includes(String(q.queryKey[0])),
        });
      }
      userIdRef.current = nextId;
      setState(
        session
          ? { status: 'authenticated', user: session.user }
          : { status: 'anonymous', user: null },
      );
    };
    const unsubscribe = onSessionChange(apply);

    // One refresh on start. Shared promise, so StrictMode's double effect sends one request.
    refreshSession()
      .then((session) => {
        if (!session) apply(null);
      })
      .catch(() => {
        apply(null);
      });

    return unsubscribe;
  }, [queryClient]);

  const hasRole = useCallback(
    (...roles: RoleName[]) =>
      state.status === 'authenticated' && roles.some((r) => state.user.roles.includes(r)),
    [state],
  );

  const updateUser = useCallback((user: User) => {
    setState((s) => (s.status === 'authenticated' && s.user.id === user.id ? { ...s, user } : s));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      user: state.user,
      hasRole,
      login: authApi.login,
      register: authApi.register,
      logout: apiLogout,
      updateUser,
    }),
    [state, hasRole, updateUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
