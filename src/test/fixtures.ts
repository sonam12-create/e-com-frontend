import type { RoleName, Session, User } from '@/api/types';

export function makeUser(roles: RoleName[] = ['customer'], overrides: Partial<User> = {}): User {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'casey@example.test',
    name: 'Casey Customer',
    roles,
    isActive: true,
    createdAt: '2026-12-06T18:41:07.512Z',
    ...overrides,
  };
}

export function makeSession(token = 'access-1', roles: RoleName[] = ['customer']): Session {
  return { user: makeUser(roles), accessToken: token, tokenType: 'Bearer', expiresIn: 900 };
}
