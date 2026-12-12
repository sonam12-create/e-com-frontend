import { createContext, useContext } from 'react';

import type { LoginInput, RegisterInput, RoleName, Session, User } from '@/api/types';

export type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'anonymous'; user: null }
  | { status: 'authenticated'; user: User };

export interface AuthContextValue {
  state: AuthState;
  user: User | null;
  /** Roles only show or hide UI; the server enforces every rule. */
  hasRole: (...roles: RoleName[]) => boolean;
  login: (input: LoginInput) => Promise<Session>;
  register: (input: RegisterInput) => Promise<Session>;
  logout: () => Promise<void>;
  /** Replace the signed-in user's profile after a server update (e.g. rename). */
  updateUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
