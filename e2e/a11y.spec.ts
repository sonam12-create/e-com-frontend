import { expect, test } from '@playwright/test';

import { go, newAccount, pickProduct, registerInUi, scan } from './helpers.ts';

test('public pages have no axe violations', async ({ page, request }) => {
  const product = await pickProduct(request);
  for (const [label, path] of [
    ['home', '/'],
    ['catalogue', '/shop'],
    ['product', `/products/${product.id}`],
    ['sign in', '/login'],
    ['register', '/register'],
    ['credits', '/credits'],
    ['not found', '/no-such-page'],
  ] as const) {
    await page.goto(path);
    await scan(page, label);
  }
});

test('customer pages have no axe violations', async ({ page, request }) => {
  const product = await pickProduct(request);
  await registerInUi(page, newAccount('a11y-customer'));
  await page.goto(`/products/${product.id}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('link', { name: 'Cart, 1 item' })).toBeVisible();
  for (const [label, path] of [
    ['cart', '/cart'],
    ['checkout', '/checkout'],
    ['profile', '/account'],
    ['orders', '/account/orders'],
    ['addresses', '/account/addresses'],
  ] as const) {
    await go(page, path);
    await scan(page, label);
  }
});

test('seller pages have no axe violations', async ({ page }) => {
  await registerInUi(page, newAccount('a11y-seller'), 'seller');
  for (const [label, path] of [
    ['my products', '/seller/products'],
    ['add a product', '/seller/products/new'],
    ['orders to fulfil', '/seller/orders'],
  ] as const) {
    await go(page, path);
    await scan(page, label);
  }
});
