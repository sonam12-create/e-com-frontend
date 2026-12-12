import { expect, test } from '@playwright/test';

import { go, newAccount, registerByApi, scan, signInUi } from './helpers.ts';

/*
  Sign-up can't create an admin, so this flow signs in with an existing admin given at run time:
  E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD (e.g. the backend's seeded admin). Never commit them.
  The role is changed on a throwaway customer created for this test, never on a real account.
*/
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test('admin: change a user’s roles', async ({ page, request }) => {
  test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run this flow.');
  const target = newAccount('target');
  await registerByApi(request, target);

  await signInUi(page, email ?? '', password ?? '');
  await page.goto('/admin/users');
  await page.getByLabel('Search users').fill(target.email);
  await expect(page).toHaveURL(/search=/);

  const list = page.getByRole('list', { name: 'Users' });
  await expect(list.getByText(target.email)).toBeVisible();
  await expect(list.getByRole('listitem')).toHaveCount(1);

  await list.getByRole('button', { name: /Roles/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Seller').check();
  const saved = page.waitForResponse(
    (r) => r.url().includes('/roles') && r.request().method() === 'PUT',
  );
  await dialog.getByRole('button', { name: 'Save roles' }).click();
  expect((await saved).status()).toBe(200);

  await expect(list.getByText(/Customer, Seller/)).toBeVisible();
});

test('admin pages have no axe violations', async ({ page }) => {
  test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run this flow.');
  await signInUi(page, email ?? '', password ?? '');
  await page.goto('/admin/users');
  await scan(page, 'users');
  for (const [label, path] of [
    ['categories', '/admin/categories'],
    ['all orders', '/admin/orders'],
  ] as const) {
    await go(page, path);
    await scan(page, label);
  }
});
