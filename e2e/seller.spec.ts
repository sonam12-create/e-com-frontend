import { expect, test } from '@playwright/test';

import { API, idempotencyKey, newAccount, registerByApi, registerInUi } from './helpers.ts';

test('seller: create a product, see it in the shop, fulfil an order for it, switch it off, delete it', async ({
  page,
  request,
}) => {
  const me = newAccount('seller');
  const name = `E2E Linen Apron ${String(Date.now()).slice(-6)}`;

  await registerInUi(page, me, 'seller');

  await test.step('add a product', async () => {
    await page.goto('/seller/products/new');
    await page.getByLabel('Name').fill(name);
    await page.getByRole('combobox', { name: 'Category' }).click();
    await page.getByRole('option', { name: 'Home & Kitchen' }).click();
    await page.getByLabel('Description (optional)').fill('Stonewashed linen, one size.');
    await page.getByLabel('Price (₹)').fill('349.50');
    await page.getByLabel('Stock').fill('5');
    await page.getByRole('button', { name: 'Add product' }).click();
    await expect(page).toHaveURL(/\/seller\/products$/);
    await expect(
      page.getByRole('list', { name: 'Products on sale' }).getByRole('link', { name, exact: true }),
    ).toBeVisible();
  });

  await test.step('shoppers see it at ₹349.50', async () => {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByText('₹349.50').first()).toBeVisible();
    await page.goBack();
  });

  await test.step('a buyer orders it; the seller finds it in Orders to fulfil', async () => {
    // The product's id, from its page address.
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(/\/products\/[0-9a-f-]{36}$/);
    const id = new URL(page.url()).pathname.split('/').pop() ?? '';
    await page.goBack();

    const buyer = await registerByApi(request, newAccount('buyer'));
    const headers = { Authorization: `Bearer ${buyer.token}` };
    await request.post(`${API}/users/me/addresses`, {
      headers,
      data: {
        recipientName: 'E2E Buyer',
        line1: '2 Test Street',
        city: 'Pune',
        postalCode: '411001',
        countryCode: 'IN',
      },
    });
    expect(
      (
        await request.post(`${API}/cart/items`, { headers, data: { productId: id, quantity: 1 } })
      ).status(),
    ).toBe(201);
    const placed = await request.post(`${API}/orders`, {
      headers: { ...headers, 'Idempotency-Key': idempotencyKey() },
      data: {},
    });
    expect(placed.status()).toBe(201);

    await page
      .getByRole('navigation', { name: 'Selling' })
      .getByRole('link', { name: 'Orders to fulfil' })
      .click();
    const list = page.getByRole('list', { name: 'Orders containing your products' });
    await list.getByRole('link').filter({ hasText: name }).first().click();
    await page.getByRole('button', { name: 'Mark as paid' }).click();
    await expect(page.getByRole('button', { name: 'Mark as shipped' })).toBeVisible();
    await page
      .getByRole('navigation', { name: 'Selling' })
      .getByRole('link', { name: 'My products' })
      .click();
  });

  await test.step('switch off keeps it reachable this visit', async () => {
    await page.getByRole('button', { name: new RegExp(`Switch off.*${name}`) }).click();
    await expect(page.getByRole('heading', { name: 'Switched off this visit' })).toBeVisible();
  });

  await test.step('delete it', async () => {
    await page.getByRole('button', { name: new RegExp(`Delete.*${name}`) }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete product' }).click();
    await expect(page.getByRole('link', { name, exact: true })).toHaveCount(0);
  });
});
