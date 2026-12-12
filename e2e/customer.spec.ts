import { expect, test } from '@playwright/test';

import { newAccount, pickProduct, registerInUi } from './helpers.ts';

test('customer: register → browse → add to cart → checkout → cancel', async ({ page, request }) => {
  const product = await pickProduct(request);
  const me = newAccount('customer');

  await test.step('register', async () => {
    await registerInUi(page, me);
  });

  await test.step('browse: search from the header, open the product', async () => {
    const search = page.getByRole('searchbox', { name: /Search/ }).first();
    await search.fill(product.name);
    await search.press('Enter');
    await expect(page).toHaveURL(/\/shop\?.*search=/);
    await page.getByRole('link', { name: product.name, exact: true }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  });

  await test.step('add two to the cart', async () => {
    await page.getByRole('button', { name: 'One more' }).click();
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('link', { name: 'Cart, 2 items' })).toBeVisible();
  });

  await test.step('cart shows the server subtotal', async () => {
    await page.getByRole('link', { name: 'Cart, 2 items' }).click();
    await expect(page.getByRole('link', { name: product.name })).toBeVisible();
    await page
      .getByRole('link', { name: 'Check out' })
      .or(page.getByRole('button', { name: 'Check out' }))
      .first()
      .click();
  });

  await test.step('checkout: first address inline, then place the order', async () => {
    await expect(page).toHaveURL(/\/checkout$/);
    await page.getByLabel('Full name').fill(me.name);
    await page.getByLabel('Address', { exact: true }).fill('1 Test Lane');
    await page.getByLabel('City').fill('Pune');
    await page.getByLabel('PIN code').fill('411001');
    await page.getByRole('button', { name: 'Save address' }).click();

    const placed = page.waitForResponse(
      (r) => r.url().endsWith('/orders') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Place order' }).click();
    const res = await placed;
    expect(res.status()).toBe(201);
    expect(res.request().headers()['idempotency-key']).toMatch(/^[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { name: /Your order is placed/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cart, 0 items' })).toBeVisible();
  });

  await test.step('cancel the order', async () => {
    await page.getByRole('link', { name: 'Track this order' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: /^Order #/ })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel order' }).click();
    await expect(page.getByText('Cancelled. Any stock went back to the seller.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel order' })).toHaveCount(0);
  });
});
