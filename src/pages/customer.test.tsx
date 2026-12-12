import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import type { Address, Cart, CartItem, Order } from '@/api/types';
import { makeUser, page } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { API, server } from '@/test/server';

const ME = makeUser();
const ORDER_ID = '30000000-0000-4000-8000-0000000000aa';

function line(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: 'line-1',
    productId: '20000000-0000-4000-8000-000000000001',
    name: 'French Press 1L',
    unitPrice: '24.99',
    quantity: 2,
    lineTotal: '49.98',
    available: true,
    ...overrides,
  };
}
const cartOf = (items: CartItem[], subtotal = '49.98'): Cart => ({
  id: 'cart-1',
  items,
  itemCount: items.reduce((n, i) => n + i.quantity, 0),
  subtotal,
});

function address(overrides: Partial<Address> = {}): Address {
  return {
    id: '40000000-0000-4000-8000-000000000001',
    label: 'Home',
    isDefault: true,
    recipientName: 'Casey Customer',
    phone: null,
    line1: '12 MG Road',
    line2: null,
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    countryCode: 'IN',
    ...overrides,
  };
}
const WORK = address({
  id: '40000000-0000-4000-8000-000000000002',
  label: 'Work',
  isDefault: false,
  line1: '1 Tech Park',
});

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: ORDER_ID,
    userId: ME.id,
    status: 'pending',
    totalAmount: '49.98',
    shippingAddress: {
      recipientName: 'Casey Customer',
      phone: null,
      line1: '12 MG Road',
      line2: null,
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      countryCode: 'IN',
    },
    items: [
      {
        productId: '20000000-0000-4000-8000-000000000001',
        productName: 'French Press 1L',
        quantity: 2,
        unitPrice: '24.99',
        lineTotal: '49.98',
      },
    ],
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    ...overrides,
  };
}

describe('cart', () => {
  it('shows server totals, changes a quantity with the line id and removes a line', async () => {
    let cart = cartOf([line()]);
    const patches: unknown[] = [];
    let deleted = '';
    renderApp('/cart', ['customer']);
    server.use(
      http.get(`${API}/cart`, () => HttpResponse.json(cart)),
      http.patch(`${API}/cart/items/:id`, async ({ request, params }) => {
        patches.push({ id: params.id, body: await request.json() });
        cart = cartOf([line({ quantity: 3, lineTotal: '74.97' })], '74.97');
        return HttpResponse.json(cart);
      }),
      http.delete(`${API}/cart/items/:id`, ({ params }) => {
        deleted = String(params.id);
        cart = cartOf([], '0.00');
        return new HttpResponse(null, { status: 204 });
      }),
    );

    expect(await screen.findByRole('link', { name: 'French Press 1L' })).toBeInTheDocument();
    expect(screen.getAllByText('₹49.98').length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole('button', { name: 'One more' }));
    await waitFor(() => {
      expect(patches).toEqual([{ id: 'line-1', body: { quantity: 3 } }]);
    });
    expect(await screen.findAllByText('₹74.97')).not.toHaveLength(0);

    await userEvent.click(screen.getByRole('button', { name: /Remove.*French Press/ }));
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
    expect(deleted).toBe('line-1');
  });

  it('blocks checkout while a line is unavailable', async () => {
    renderApp('/cart', ['customer']);
    server.use(
      http.get(`${API}/cart`, () => HttpResponse.json(cartOf([line({ available: false })]))),
    );
    expect(await screen.findByText(/Not available in this quantity/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check out' })).toBeDisabled();
  });
});

describe('checkout', () => {
  function checkoutApi(responses: (() => Response)[]) {
    const calls: { key: string | null; body: unknown }[] = [];
    server.use(
      http.get(`${API}/cart`, () => HttpResponse.json(cartOf([line()]))),
      http.get(`${API}/users/me/addresses`, () => HttpResponse.json({ data: [address(), WORK] })),
      http.post(`${API}/orders`, async ({ request }) => {
        calls.push({ key: request.headers.get('Idempotency-Key'), body: await request.json() });
        const next = responses.shift();
        return next ? next() : HttpResponse.json(order(), { status: 201 });
      }),
      http.get(`${API}/orders/:id`, () => HttpResponse.json(order())),
    );
    return calls;
  }

  it('retries a dropped request with the same key and shows the confirmation', async () => {
    const { router } = renderApp('/checkout', ['customer']);
    const calls = checkoutApi([() => HttpResponse.error()]);

    const home = await screen.findByRole('radio', { name: /12 MG Road/ });
    expect(home).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: /1 Tech Park/ }));

    await userEvent.click(screen.getByRole('button', { name: 'Place order' }));
    expect(await screen.findByText(/connection dropped/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByRole('heading', { name: /Your order is placed/ })).toBeVisible();
    expect(router.state.location.pathname).toBe(`/checkout/done/${ORDER_ID}`);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.body).toEqual({ addressId: WORK.id });
    expect(calls[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
    expect(calls[1]?.key).toBe(calls[0]?.key);
  });

  it('names a sold-out item and uses a new key for the next attempt', async () => {
    renderApp('/checkout', ['customer']);
    const calls = checkoutApi([
      () =>
        HttpResponse.json(
          {
            error: {
              code: 'INSUFFICIENT_STOCK',
              message: 'Insufficient stock',
              details: [{ path: 'items', message: '20000000-0000-4000-8000-000000000001' }],
            },
          },
          { status: 409 },
        ),
    ]);

    await userEvent.click(await screen.findByRole('button', { name: 'Place order' }));
    expect(await screen.findByText(/French Press 1L sold out/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: /Your order is placed/ });
    expect(calls[1]?.key).not.toBe(calls[0]?.key);
  });

  it('asks for an address first when there is none, sending only documented fields', async () => {
    renderApp('/checkout', ['customer']);
    let saved: unknown;
    const created = address({ id: '40000000-0000-4000-8000-000000000009' });
    let list: Address[] = [];
    server.use(
      http.get(`${API}/cart`, () => HttpResponse.json(cartOf([line()]))),
      http.get(`${API}/users/me/addresses`, () => HttpResponse.json({ data: list })),
      http.post(`${API}/users/me/addresses`, async ({ request }) => {
        saved = await request.json();
        list = [created];
        return HttpResponse.json(created, { status: 201 });
      }),
    );

    expect(await screen.findByText('Add a delivery address')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Full name'), 'Casey Customer');
    await userEvent.type(screen.getByLabelText('Address'), '12 MG Road');
    await userEvent.type(screen.getByLabelText('City'), 'Pune');
    await userEvent.type(screen.getByLabelText('PIN code'), '411001');
    await userEvent.click(screen.getByRole('button', { name: 'Save address' }));

    await waitFor(() => {
      expect(saved).toEqual({
        recipientName: 'Casey Customer',
        line1: '12 MG Road',
        city: 'Pune',
        postalCode: '411001',
        countryCode: 'IN',
      });
    });
    expect(await screen.findByRole('radio', { name: /12 MG Road/ })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled();
  });
});

describe('orders', () => {
  it('filters by status through the URL and the API', async () => {
    const urls: URL[] = [];
    const { router } = renderApp('/account/orders', ['customer']);
    server.use(
      http.get(`${API}/orders`, ({ request }) => {
        urls.push(new URL(request.url));
        return HttpResponse.json(page([order()], 1, 10, 1));
      }),
    );
    const list = await screen.findByRole('list', { name: 'Your orders' });
    expect(within(list).getByText('#30000000')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Shipped' }));
    await waitFor(() => {
      expect(urls.at(-1)?.searchParams.get('status')).toBe('shipped');
    });
    expect(router.state.location.search).toBe('?status=shipped');
  });

  it('cancels a pending order after confirming', async () => {
    let current = order();
    let cancelled = false;
    renderApp(`/account/orders/${ORDER_ID}`, ['customer']);
    server.use(
      http.get(`${API}/orders/:id`, () => HttpResponse.json(current)),
      http.get(`${API}/orders`, () => HttpResponse.json(page([current], 1, 10, 1))),
      http.post(`${API}/orders/:id/cancel`, () => {
        cancelled = true;
        current = order({ status: 'cancelled' });
        return HttpResponse.json(current);
      }),
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel order' }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel order' }));

    expect(await screen.findByText(/Any stock went back/)).toBeInTheDocument();
    expect(cancelled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });

  it('shows no Cancel button once an order has shipped', async () => {
    renderApp(`/account/orders/${ORDER_ID}`, ['customer']);
    server.use(
      http.get(`${API}/orders/:id`, () => HttpResponse.json(order({ status: 'shipped' }))),
    );
    expect(await screen.findByText('On its way to the delivery address.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });
});

describe('account', () => {
  it('sets a default address and refetches the list', async () => {
    let list = [address(), WORK];
    let defaulted = '';
    renderApp('/account/addresses', ['customer']);
    server.use(
      http.get(`${API}/users/me/addresses`, () => HttpResponse.json({ data: list })),
      http.post(`${API}/users/me/addresses/:id/default`, ({ params }) => {
        defaulted = String(params.id);
        list = [
          { ...WORK, isDefault: true },
          { ...address(), isDefault: false },
        ];
        return HttpResponse.json(list[0]);
      }),
    );
    await userEvent.click(await screen.findByRole('button', { name: /Set as default.*Work/ }));
    await waitFor(() => {
      expect(defaulted).toBe(WORK.id);
    });
    expect(await screen.findByRole('button', { name: /Set as default.*Home/ })).toBeInTheDocument();
  });

  it('renames the user and updates the account header', async () => {
    let body: unknown;
    renderApp('/account', ['customer']);
    server.use(
      http.patch(`${API}/users/:id`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(makeUser(['customer'], { name: 'Casey Q. Customer' }));
      }),
    );
    const input = await screen.findByLabelText('Name');
    await userEvent.clear(input);
    await userEvent.type(input, 'Casey Q. Customer');
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    await waitFor(() => {
      expect(body).toEqual({ name: 'Casey Q. Customer' });
    });
    expect(await screen.findByText('Casey Q. Customer', { selector: 'p' })).toBeInTheDocument();
  });
});
