/**
 * One typed function per endpoint (handoff section 4). Bodies carry only documented fields:
 * never price/userId/sellerId/role/totalAmount derived by the server.
 */
import { api, apiRaw, qs, startSession } from './client';
import type {
  Address,
  AddressInput,
  Cart,
  Category,
  CategoryInput,
  CategoryListParams,
  CheckoutInput,
  ForwardStatus,
  LoginInput,
  Order,
  OrderListParams,
  Paginated,
  Product,
  ProductInput,
  ProductListParams,
  RegisterInput,
  RoleName,
  Session,
  User,
  UserListParams,
} from './types';

const json = (method: string, body?: unknown) => ({ method, body });

export const authApi = {
  login: async (input: LoginInput) =>
    startSession(
      await api<Session>('/auth/login', {
        ...json('POST', { email: input.email, password: input.password }),
        anonymous: true,
      }),
    ),
  register: async (input: RegisterInput) =>
    startSession(
      await api<Session>('/auth/register', {
        ...json('POST', {
          email: input.email,
          password: input.password,
          name: input.name,
          ...(input.role && { role: input.role }),
        }),
        anonymous: true,
      }),
    ),
  me: () => api<{ user: User }>('/auth/me'),
};

export const usersApi = {
  list: (params: UserListParams = {}, signal?: AbortSignal) =>
    api<Paginated<User>>(`/users${qs(params)}`, { signal }),
  get: (id: string, signal?: AbortSignal) => api<User>(`/users/${id}`, { signal }),
  rename: (id: string, name: string) => api<User>(`/users/${id}`, json('PATCH', { name })),
  setRoles: (id: string, roles: RoleName[]) =>
    api<User>(`/users/${id}/roles`, json('PUT', { roles })),
  setStatus: (id: string, isActive: boolean) =>
    api<User>(`/users/${id}/status`, json('PATCH', { isActive })),
};

export const addressesApi = {
  list: (signal?: AbortSignal) => api<{ data: Address[] }>('/users/me/addresses', { signal }),
  create: (input: AddressInput) => api<Address>('/users/me/addresses', json('POST', input)),
  update: (id: string, input: Partial<AddressInput>) =>
    api<Address>(`/users/me/addresses/${id}`, json('PATCH', input)),
  setDefault: (id: string) => api<Address>(`/users/me/addresses/${id}/default`, json('POST')),
  remove: (id: string) => api<undefined>(`/users/me/addresses/${id}`, json('DELETE')),
};

export const categoriesApi = {
  list: (params: CategoryListParams = {}, signal?: AbortSignal) =>
    api<Paginated<Category>>(`/categories${qs(params)}`, { signal, anonymous: true }),
  get: (id: string, signal?: AbortSignal) =>
    api<Category>(`/categories/${id}`, { signal, anonymous: true }),
  create: (input: CategoryInput) => api<Category>('/categories', json('POST', input)),
  update: (id: string, input: Partial<CategoryInput>) =>
    api<Category>(`/categories/${id}`, json('PATCH', input)),
  remove: (id: string) => api<undefined>(`/categories/${id}`, json('DELETE')),
};

export const productsApi = {
  list: (params: ProductListParams = {}, signal?: AbortSignal) =>
    api<Paginated<Product>>(`/products${qs(params)}`, { signal, anonymous: true }),
  /**
   * Anonymous by default: an expired token returns 401 even on this public route.
   * Pass `withAuth` only when a seller/admin needs to see an inactive product.
   */
  get: (id: string, opts: { withAuth?: boolean; signal?: AbortSignal } = {}) =>
    api<Product>(`/products/${id}`, { signal: opts.signal, anonymous: !opts.withAuth }),
  create: (input: ProductInput) => api<Product>('/products', json('POST', input)),
  update: (id: string, input: Partial<ProductInput>) =>
    api<Product>(`/products/${id}`, json('PATCH', input)),
  remove: (id: string) => api<undefined>(`/products/${id}`, json('DELETE')),
};

export const cartApi = {
  get: (signal?: AbortSignal) => api<Cart>('/cart', { signal }),
  add: (productId: string, quantity?: number) =>
    api<Cart>('/cart/items', json('POST', { productId, ...(quantity && { quantity }) })),
  setQuantity: (lineId: string, quantity: number) =>
    api<Cart>(`/cart/items/${lineId}`, json('PATCH', { quantity })),
  removeLine: (lineId: string) => api<undefined>(`/cart/items/${lineId}`, json('DELETE')),
  clear: () => api<undefined>('/cart', json('DELETE')),
};

export const ordersApi = {
  /** Idempotent checkout: pass the same key when retrying the same attempt. */
  checkout: async (input: CheckoutInput, idempotencyKey: string) => {
    const res = await apiRaw<Order>('/orders', {
      ...json('POST', input.addressId ? { addressId: input.addressId } : {}),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return { order: res.data, replayed: res.headers.get('Idempotent-Replayed') === 'true' };
  },
  list: (params: OrderListParams = {}, signal?: AbortSignal) =>
    api<Paginated<Order>>(`/orders${qs(params)}`, { signal }),
  /** Seller: orders containing my products, newest first (GET /orders/selling). */
  listSelling: (params: OrderListParams = {}, signal?: AbortSignal) =>
    api<Paginated<Order>>(`/orders/selling${qs(params)}`, { signal }),
  get: (id: string, signal?: AbortSignal) => api<Order>(`/orders/${id}`, { signal }),
  setStatus: (id: string, status: ForwardStatus) =>
    api<Order>(`/orders/${id}/status`, json('PATCH', { status })),
  cancel: (id: string) => api<Order>(`/orders/${id}/cancel`, json('POST')),
};
