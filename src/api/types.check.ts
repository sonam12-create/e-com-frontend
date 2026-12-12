/**
 * Compile-time contract check: the handwritten request types (handoff section 6) must match the
 * request bodies and query params in the live OpenAPI spec (schema.d.ts). `npm run typecheck`
 * fails if the backend changes a body. Regenerate with `npm run gen:api`.
 */
import type { paths } from './schema';
import type {
  AddressInput,
  CategoryInput,
  ForwardStatus,
  LoginInput,
  ProductInput,
  RegisterInput,
  RoleName,
} from './types';

type Flat<T> = { [K in keyof T]: T[K] };
/* eslint-disable @typescript-eslint/no-unnecessary-type-parameters -- standard exact-equality trick */
type Equals<A, B> =
  (<T>() => T extends Flat<A> ? 1 : 2) extends <T>() => T extends Flat<B> ? 1 : 2 ? true : false;
/* eslint-enable @typescript-eslint/no-unnecessary-type-parameters */
type Assert<T extends true> = T;
type Body<P extends keyof paths, M extends 'post' | 'patch' | 'put'> = paths[P][M] extends {
  requestBody?: { content: { 'application/json': infer B } };
}
  ? B
  : never;

export type ContractChecks = [
  Assert<Equals<Body<'/auth/register', 'post'>, RegisterInput>>,
  Assert<Equals<Body<'/auth/login', 'post'>, LoginInput>>,
  Assert<Equals<Body<'/users/me/addresses', 'post'>, AddressInput>>,
  Assert<Equals<Body<'/users/me/addresses/{id}', 'patch'>, Partial<AddressInput>>>,
  Assert<Equals<Body<'/categories', 'post'>, CategoryInput>>,
  Assert<Equals<Body<'/categories/{id}', 'patch'>, Partial<CategoryInput>>>,
  Assert<Equals<Body<'/products', 'post'>, ProductInput>>,
  Assert<Equals<Body<'/products/{id}', 'patch'>, Partial<ProductInput>>>,
  Assert<Equals<Body<'/users/{id}/roles', 'put'>, { roles: RoleName[] }>>,
  Assert<Equals<Body<'/users/{id}/status', 'patch'>, { isActive: boolean }>>,
  Assert<Equals<Body<'/users/{id}', 'patch'>, { name?: string }>>,
  Assert<Equals<Body<'/orders/{id}/status', 'patch'>, { status: ForwardStatus }>>,
];
