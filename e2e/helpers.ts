import { randomBytes, randomUUID } from 'node:crypto';

import AxeBuilder from '@axe-core/playwright';
import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const API = process.env.VITE_API_URL ?? 'http://localhost:3000';

export interface Account {
  name: string;
  email: string;
  password: string;
}

/** A throwaway account on localhost. The password is random and never printed. */
export function newAccount(kind: string): Account {
  const id = `${String(Date.now())}-${randomBytes(3).toString('hex')}`;
  return {
    name: `E2E ${kind[0]?.toUpperCase() ?? ''}${kind.slice(1)}`,
    email: `e2e-${kind}-${id}@example.test`,
    password: `${randomBytes(12).toString('base64url')}aA1!`,
  };
}

/** Registers through the API (for accounts a test needs but doesn't exercise). */
export async function registerByApi(
  request: APIRequestContext,
  account: Account,
  role: 'customer' | 'seller' = 'customer',
): Promise<{ id: string; token: string }> {
  const res = await request.post(`${API}/auth/register`, {
    data: { ...account, role },
  });
  expect(res.status(), 'register').toBe(201);
  const body = (await res.json()) as { user: { id: string }; accessToken: string };
  return { id: body.user.id, token: body.accessToken };
}

/** Registers through the UI and waits until the header shows the signed-in account. */
export async function registerInUi(page: Page, account: Account, role?: 'seller') {
  await page.goto(role ? '/register?role=seller' : '/register');
  await page.getByLabel('Name').fill(account.name);
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Create my account' }).click();
  await expect(
    page.getByRole('button', { name: `Account menu for ${account.name}` }),
  ).toBeVisible();
}

export async function signInUi(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: /^Account menu for / })).toBeVisible();
}

interface ListedProduct {
  id: string;
  name: string;
  stock: number;
  price: string;
}

/** An in-stock product whose name is unique enough to find with the search box. */
export async function pickProduct(request: APIRequestContext): Promise<ListedProduct> {
  const res = await request.get(`${API}/products?limit=50&sort=newest`);
  expect(res.ok()).toBeTruthy();
  const { data } = (await res.json()) as { data: ListedProduct[] };
  const counts = new Map<string, number>();
  for (const p of data) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
  const product = data.find(
    (p) => p.stock >= 5 && counts.get(p.name) === 1 && !p.name.startsWith('E2E'),
  );
  if (!product) throw new Error('No in-stock product to buy: seed the backend first.');
  return product;
}

export const idempotencyKey = () => randomUUID();

/**
 * Navigates inside the app (clicking a visible link) when it can: a full reload refreshes the
 * session, and the API allows 10 refreshes a minute per IP.
 */
export async function go(page: Page, path: string) {
  const link = page.locator(`a[href="${path}"]:visible`).first();
  if ((await link.count()) > 0) await link.click();
  else await page.goto(path);
  await expect(page).toHaveURL((url) => url.pathname === path);
}

/** WCAG 2.2 A/AA rules from axe; every violation fails with its rule and the first targets. */
export async function scan(page: Page, label: string) {
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('main')).toBeVisible();
  // Measure final colours, not a toast or dialog halfway through its fade-in.
  // (A string: this file is typed for Node, the expression runs in the page.)
  await page.waitForFunction("document.getAnimations().every((a) => a.playState !== 'running')");
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = violations.map(
    (v) =>
      `${v.id} (${v.impact ?? '?'}): ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(' '))
        .join(' | ')}`,
  );
  expect(summary, `axe on ${label}`).toEqual([]);
}
