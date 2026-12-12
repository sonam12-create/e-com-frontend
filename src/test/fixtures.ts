import type { Category, Product, RoleName, Session, User } from '@/api/types';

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

export const BOOKS: Category = {
  id: '10000000-0000-4000-8000-000000000001',
  name: 'Books',
  slug: 'books',
};
export const KITCHEN: Category = {
  id: '10000000-0000-4000-8000-000000000002',
  name: 'Home & Kitchen',
  slug: 'home-kitchen',
};

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '20000000-0000-4000-8000-000000000001',
    name: 'French Press 1L',
    description: 'Borosilicate glass, steel plunger.',
    price: '24.99',
    stock: 12,
    isActive: true,
    sellerId: '00000000-0000-4000-8000-000000000002',
    category: KITCHEN,
    createdAt: '2026-12-06T18:41:07.512Z',
    updatedAt: '2026-12-06T18:41:07.512Z',
    ...overrides,
  };
}

export function page<T>(data: T[], page = 1, limit = 20, total = data.length) {
  return { data, meta: { page, limit, total } };
}
