import { expect, test, type Page } from '@playwright/test';

import { go, newAccount, pickProduct, registerInUi } from './helpers.ts';

/*
  README screenshots at 390 and 1440 px: `npm run shots` (backend running, rate limits off).
  Written to docs/screenshots/<page>-<width>.jpg. Uses throwaway accounts only.
  Admin pages are included when E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD are set.
*/
const WIDTHS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;

async function shoot(page: Page, name: string) {
  await page.waitForLoadState('networkidle');
  // No passing toast over the header.
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 15_000 });
  await page.waitForFunction("document.getAnimations().every((a) => a.playState !== 'running')");
  for (const size of WIDTHS) {
    await page.setViewportSize(size);
    await page.evaluate('window.scrollTo(0, 0)');
    await page.waitForTimeout(250);
    await page.screenshot({
      path: `docs/screenshots/${name}-${String(size.width)}.jpg`,
      type: 'jpeg',
      quality: 80,
    });
  }
}

test.describe.configure({ mode: 'serial' });
test.use({ viewport: { width: 1440, height: 900 } });

test('storefront and customer screens', async ({ page, request }) => {
  const product = await pickProduct(request);

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await shoot(page, 'home');

  await go(page, '/shop');
  await shoot(page, 'catalogue');

  await page.goto(`/products/${product.id}`);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  await shoot(page, 'product');

  await page.goto('/login');
  await shoot(page, 'sign-in');

  const me = newAccount('shots');
  await registerInUi(page, me);
  await page.goto(`/products/${product.id}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('link', { name: 'Cart, 1 item' })).toBeVisible();
  await go(page, '/cart');
  await shoot(page, 'cart');

  await page
    .getByRole('button', { name: 'Check out' })
    .or(page.getByRole('link', { name: 'Check out' }))
    .first()
    .click();
  await page.getByLabel('Full name').fill(me.name);
  await page.getByLabel('Address', { exact: true }).fill('12 MG Road');
  await page.getByLabel('City').fill('Pune');
  await page.getByLabel('PIN code').fill('411001');
  await page.getByRole('button', { name: 'Save address' }).click();
  await expect(page.getByRole('button', { name: 'Place order' })).toBeEnabled();
  await shoot(page, 'checkout');

  await page.getByRole('button', { name: 'Place order' }).click();
  await page.getByRole('link', { name: 'Track this order' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Order #/ })).toBeVisible();
  await shoot(page, 'order');
  // Leave no open demo order behind.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.getByText(/Cancelled\./)).toBeVisible();
});

test('seller screens', async ({ page }) => {
  await registerInUi(page, newAccount('shots-seller'), 'seller');
  await go(page, '/seller/products/new');
  await shoot(page, 'seller-add-product');
  await go(page, '/seller/products');
  await shoot(page, 'seller-products');
});

test('admin screens', async ({ page }) => {
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD for admin shots.');
  await page.goto('/login');
  await page.getByLabel('Email').fill(email ?? '');
  await page.getByLabel('Password').fill(password ?? '');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: /^Account menu for / })).toBeVisible();
  await page.goto('/admin/users');
  await expect(page.getByRole('list', { name: 'Users' })).toBeVisible();
  await shoot(page, 'admin-users');
});
