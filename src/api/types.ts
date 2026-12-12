/**
 * Response and input types from FRONTEND_HANDOFF.md section 6 (the API contract).
 * The OpenAPI spec (schema.d.ts, `npm run gen:api`) documents request bodies only, so request
 * inputs are cross-checked against it in `types.check.ts`; responses follow the handoff.
 */
export type RoleName = 'customer' | 'seller' | 'admin';
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';
/** Decimal string with 2 decimals, e.g. "19.90". Never do arithmetic on it in the browser. */
export type Money = string;
/** ISO 8601 UTC timestamp. */
export type IsoDate = string;

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}

export interface User {
  id: string;
  email: string;
  name: string;
  roles: RoleName[];
  isActive: boolean;
  createdAt: IsoDate;
}

export interface Session {
  user: User;
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface Address {
  id: string;
  label: string | null;
  isDefault: boolean;
  recipientName: string;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  countryCode: string;
}
export type AddressInput = Omit<
  Address,
  'id' | 'isDefault' | 'label' | 'phone' | 'line2' | 'state'
> & {
  label?: string | null;
  phone?: string | null;
  line2?: string | null;
  state?: string | null;
  isDefault?: boolean;
};

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: Money;
  stock: number;
  isActive: boolean;
  sellerId: string;
  category: Category;
  createdAt: IsoDate;
  updatedAt: IsoDate;
}
export interface ProductInput {
  categoryId: string;
  name: string;
  description?: string;
  price: Money | number;
  stock: number;
  isActive?: boolean;
}
export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'name';

export interface CartItem {
  /** Cart line id: use for PATCH/DELETE /cart/items/:id. */
  id: string;
  productId: string;
  name: string;
  /** Current price; locked in at checkout. */
  unitPrice: Money;
  quantity: number;
  lineTotal: Money;
  /** false: product inactive or not enough stock right now. */
  available: boolean;
}
export interface Cart {
  id: string;
  items: CartItem[];
  /** Sum of quantities. */
  itemCount: number;
  subtotal: Money;
}

export type ShippingAddress = Omit<Address, 'id' | 'isDefault' | 'label'>;

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  /** Price paid. */
  unitPrice: Money;
  lineTotal: Money;
}

export interface Order {
  id: string;
  userId: string;
  status: OrderStatus;
  totalAmount: Money;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  createdAt: IsoDate;
  updatedAt: IsoDate;
}

export interface ErrorDetail {
  path: string;
  message: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: ErrorDetail[] };
}

// Request bodies (send only these fields; the server rejects unknown ones)
export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  role?: 'customer' | 'seller';
}
export interface LoginInput {
  email: string;
  password: string;
}
export interface CategoryInput {
  name: string;
  slug?: string;
}
export interface CheckoutInput {
  addressId?: string;
}
export type ForwardStatus = Exclude<OrderStatus, 'pending' | 'cancelled'>;

// Query params
export interface PageParams {
  page?: number;
  limit?: number;
}
export interface ProductListParams extends PageParams {
  categoryId?: string;
  sellerId?: string;
  minPrice?: string;
  maxPrice?: string;
  search?: string;
  sort?: ProductSort;
}
export interface UserListParams extends PageParams {
  search?: string;
  role?: RoleName;
  isActive?: boolean;
}
export interface OrderListParams extends PageParams {
  status?: OrderStatus;
}
export interface CategoryListParams extends PageParams {
  search?: string;
}
