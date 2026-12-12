import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import type { Category, Order, Product, User } from '@/api/types';
import { BOOKS, KITCHEN, makeProduct, makeUser, page } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { API, server } from '@/test/server';

const ME = makeUser(['seller']);
const ORDER_ID = '30000000-0000-4000-8000-0000000000bb';
const mine = (o: Partial<Product> = {}) => makeProduct({ sellerId: ME.id, ...o });

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: ORDER_ID,
    userId: '00000000-0000-4000-8000-000000000009',
    status: 'pending',
    totalAmount: '24.99',
    shippingAddress: {
      recipientName: 'Riya Buyer',
      phone: null,
      line1: '4 Lake Road',
      line2: null,
      city: 'Kochi',
      state: null,
      postalCode: '682001',
      countryCode: 'IN',
    },
    items: [
      {
        productId: makeProduct().id,
        productName: 'French Press 1L',
        quantity: 1,
        unitPrice: '24.99',
        lineTotal: '24.99',
      },
    ],
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    ...overrides,
  };
}

const categories = (list: Category[] = [BOOKS, KITCHEN]) =>
  http.get(`${API}/categories`, () => HttpResponse.json(page(list, 1, 50)));

describe('seller products', () => {
  it("lists the seller's products and keeps a switched-off one so it can come back", async () => {
    let product = mine();
    const lists: URLSearchParams[] = [];
    const patches: unknown[] = [];
    renderApp('/seller/products', ['seller']);
    server.use(
      http.get(`${API}/products`, ({ request }) => {
        lists.push(new URL(request.url).searchParams);
        return HttpResponse.json(page(product.isActive ? [product] : []));
      }),
      http.patch(`${API}/products/:id`, async ({ request }) => {
        const body = (await request.json()) as Partial<Product>;
        patches.push(body);
        product = { ...product, ...body };
        return HttpResponse.json(product);
      }),
    );

    const onSale = await screen.findByRole('list', { name: 'Products on sale' });
    expect(within(onSale).getByRole('link', { name: 'French Press 1L' })).toBeInTheDocument();
    expect(lists[0]?.get('sellerId')).toBe(ME.id);

    await userEvent.click(screen.getByRole('button', { name: /Switch off.*French Press/ }));
    expect(await screen.findByRole('heading', { name: 'Switched off this visit' })).toBeVisible();
    expect(patches).toEqual([{ isActive: false }]);
    expect(await screen.findByText('Nothing on sale yet')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Switch on.*French Press/ }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Switched off this visit' })).toBeNull();
    });
    expect(patches).toEqual([{ isActive: false }, { isActive: true }]);
  });

  it('adds a product with the full body and a string price', async () => {
    const bodies: unknown[] = [];
    const { router } = renderApp('/seller/products/new', ['seller']);
    server.use(
      categories(),
      http.post(`${API}/products`, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(mine({ name: 'Linen Apron' }), { status: 201 });
      }),
      http.get(`${API}/products`, () => HttpResponse.json(page([]))),
    );

    const name = await screen.findByLabelText('Name');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));
    expect(await screen.findByText('Give the product a name.')).toBeInTheDocument();
    expect(screen.getByText('Choose a category.')).toBeInTheDocument();

    await userEvent.type(name, 'Linen Apron');
    await userEvent.click(screen.getByRole('combobox', { name: 'Category' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Home & Kitchen' }));
    await userEvent.type(screen.getByLabelText('Price (₹)'), '499.50');
    await userEvent.type(screen.getByLabelText('Stock'), '8');
    await userEvent.click(screen.getByRole('button', { name: 'Add product' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/seller/products');
    });
    expect(bodies).toEqual([
      { categoryId: KITCHEN.id, name: 'Linen Apron', price: '499.50', stock: 8, isActive: true },
    ]);
  });

  it('edits with only the changed fields and shows server field errors', async () => {
    const bodies: unknown[] = [];
    renderApp(`/seller/products/${makeProduct().id}/edit`, ['seller']);
    server.use(
      categories(),
      http.get(`${API}/products/:id`, () => HttpResponse.json(mine())),
      http.patch(`${API}/products/:id`, async ({ request }) => {
        bodies.push(await request.json());
        return bodies.length === 1
          ? HttpResponse.json(
              {
                error: {
                  code: 'VALIDATION_ERROR',
                  message: 'Invalid input',
                  details: [{ path: 'body.price', message: 'Price is too high' }],
                },
              },
              { status: 400 },
            )
          : HttpResponse.json(mine({ price: '29.00' }));
      }),
    );

    const price = await screen.findByLabelText('Price (₹)');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await userEvent.clear(price);
    await userEvent.type(price, '29');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Price is too high')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(bodies).toEqual([{ price: '29' }, { price: '29' }]);
    });
  });
});

describe('orders to fulfil', () => {
  it("lists orders with the seller's products, filters by status and moves one forward", async () => {
    let current = order();
    const lists: URLSearchParams[] = [];
    const statuses: unknown[] = [];
    const { router } = renderApp('/seller/orders', ['seller']);
    server.use(
      http.get(`${API}/orders/selling`, ({ request }) => {
        const q = new URL(request.url).searchParams;
        lists.push(q);
        const status = q.get('status');
        return HttpResponse.json(page(!status || status === current.status ? [current] : []));
      }),
      http.get(`${API}/orders/:id`, () => HttpResponse.json(current)),
      http.patch(`${API}/orders/:id/status`, async ({ request }) => {
        const body = (await request.json()) as { status: Order['status'] };
        statuses.push(body);
        current = { ...current, status: body.status };
        return HttpResponse.json(current);
      }),
    );

    const list = await screen.findByRole('list', { name: 'Orders containing your products' });
    expect(within(list).getByText('French Press 1L')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Paid' }));
    expect(await screen.findByText('No paid orders')).toBeInTheDocument();
    expect(lists.at(-1)?.get('status')).toBe('paid');
    await userEvent.click(screen.getByRole('button', { name: 'All' }));

    await userEvent.click(
      within(
        await screen.findByRole('list', { name: 'Orders containing your products' }),
      ).getByRole('link'),
    );
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/seller/orders/${ORDER_ID}`);
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as paid' }));
    expect(await screen.findByRole('button', { name: 'Mark as shipped' })).toBeInTheDocument();
    expect(statuses).toEqual([{ status: 'paid' }]);
    // A seller isn't the buyer: no cancel.
    expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull();
  });

  it('says so when no one has bought anything yet', async () => {
    renderApp('/seller/orders', ['seller']);
    server.use(http.get(`${API}/orders/selling`, () => HttpResponse.json(page([]))));
    expect(await screen.findByText('No orders yet')).toBeInTheDocument();
    expect(
      screen.getByText('When someone buys one of your products, the order shows up here.'),
    ).toBeInTheDocument();
  });

  it('sends old order-number links to the order itself', async () => {
    const { router } = renderApp(`/seller/fulfilment?order=${ORDER_ID}`, ['seller']);
    server.use(
      http.get(`${API}/orders/:id`, () => HttpResponse.json(order({ status: 'delivered' }))),
    );
    expect(await screen.findByRole('heading', { name: /Order #/ })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/seller/orders/${ORDER_ID}`);
    expect(screen.queryByRole('button', { name: /Mark as/ })).toBeNull();
  });
});

describe('admin users', () => {
  const OTHER: User = makeUser(['customer'], {
    id: '00000000-0000-4000-8000-000000000005',
    name: 'Dev Shopper',
    email: 'dev@example.test',
  });

  it('filters in the URL, edits roles and deactivates; own row is locked', async () => {
    const lists: URLSearchParams[] = [];
    const roleBodies: unknown[] = [];
    const statusBodies: unknown[] = [];
    let other = OTHER;
    const { router } = renderApp('/admin/users', ['admin']);
    server.use(
      http.get(`${API}/users`, ({ request }) => {
        lists.push(new URL(request.url).searchParams);
        return HttpResponse.json(page([makeUser(['admin']), other]));
      }),
      http.put(`${API}/users/:id/roles`, async ({ request }) => {
        const body = (await request.json()) as { roles: User['roles'] };
        roleBodies.push(body);
        other = { ...other, roles: body.roles };
        return HttpResponse.json(other);
      }),
      http.patch(`${API}/users/:id/status`, async ({ request }) => {
        const body = (await request.json()) as { isActive: boolean };
        statusBodies.push(body);
        other = { ...other, isActive: body.isActive };
        return HttpResponse.json(other);
      }),
    );

    const list = await screen.findByRole('list', { name: 'Users' });
    expect(within(list).getByRole('button', { name: /Roles.*Casey/ })).toBeDisabled();
    expect(within(list).getByRole('button', { name: /Deactivate.*Casey/ })).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Search users'), 'dev');
    await waitFor(() => {
      expect(router.state.location.search).toBe('?search=dev');
    });
    await waitFor(() => {
      expect(lists.at(-1)?.get('search')).toBe('dev');
    });

    await userEvent.click(screen.getByRole('button', { name: /Roles.*Dev Shopper/ }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByLabelText('Seller'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save roles' }));
    await waitFor(() => {
      expect(roleBodies).toEqual([{ roles: ['customer', 'seller'] }]);
    });

    await userEvent.click(screen.getByRole('button', { name: /Deactivate.*Dev Shopper/ }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Deactivate' }),
    );
    expect(await screen.findByRole('button', { name: /^Activate.*Dev Shopper/ })).toBeVisible();
    expect(statusBodies).toEqual([{ isActive: false }]);
  });
});

describe('admin categories', () => {
  it('adds a category, maps a duplicate to the field and shows why a delete failed', async () => {
    const bodies: unknown[] = [];
    renderApp('/admin/categories', ['admin']);
    server.use(
      categories([BOOKS]),
      http.post(`${API}/categories`, async ({ request }) => {
        bodies.push(await request.json());
        return bodies.length === 1
          ? HttpResponse.json(
              {
                error: {
                  code: 'CONFLICT',
                  message: 'Category already exists',
                  details: [{ path: 'body.slug', message: 'This slug is taken' }],
                },
              },
              { status: 409 },
            )
          : HttpResponse.json(KITCHEN, { status: 201 });
      }),
      http.delete(`${API}/categories/:id`, () =>
        HttpResponse.json(
          { error: { code: 'CONFLICT', message: 'Category still has products' } },
          { status: 409 },
        ),
      ),
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Add a category' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Books');
    await userEvent.type(screen.getByLabelText('Slug (optional)'), 'Bad Slug');
    await userEvent.click(screen.getByRole('button', { name: 'Add category' }));
    expect(await screen.findByText(/Lowercase letters, digits/)).toBeInTheDocument();
    expect(bodies).toEqual([]);

    await userEvent.clear(screen.getByLabelText('Slug (optional)'));
    await userEvent.type(screen.getByLabelText('Slug (optional)'), 'books');
    await userEvent.click(screen.getByRole('button', { name: 'Add category' }));
    expect(await screen.findByText('This slug is taken')).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Name'));
    await userEvent.type(screen.getByLabelText('Name'), 'Home & Kitchen');
    await userEvent.clear(screen.getByLabelText('Slug (optional)'));
    await userEvent.click(screen.getByRole('button', { name: 'Add category' }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Add category' })).toBeNull();
    });
    expect(bodies).toEqual([{ name: 'Books', slug: 'books' }, { name: 'Home & Kitchen' }]);

    await userEvent.click(screen.getByRole('button', { name: /Delete.*Books/ }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Delete category',
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't delete Books: Category still has products",
    );
  });
});

describe('admin orders', () => {
  it('lists every order and opens one with the forward action and cancel', async () => {
    const { router } = renderApp('/admin/orders', ['admin']);
    server.use(
      http.get(`${API}/orders`, () => HttpResponse.json(page([order({ status: 'paid' })]))),
      http.get(`${API}/orders/:id`, () => HttpResponse.json(order({ status: 'paid' }))),
    );
    const list = await screen.findByRole('list', { name: 'All orders' });
    await userEvent.click(within(list).getByRole('link'));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/admin/orders/${ORDER_ID}`);
    });
    expect(await screen.findByRole('button', { name: 'Mark as shipped' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel order' })).toBeInTheDocument();
  });

  it('keeps customers out of admin screens', async () => {
    renderApp('/admin/users', ['customer']);
    expect(await screen.findByRole('heading', { name: /don.t have access/i })).toBeInTheDocument();
  });
});

describe('account for non-buyers', () => {
  it('shows an admin-only account just its profile; orders and addresses are for customers', async () => {
    renderApp('/account', ['admin']);
    const nav = await screen.findByRole('navigation', { name: 'Account' });
    expect(within(nav).getByRole('link', { name: 'Profile' })).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Orders' })).toBeNull();
    expect(within(nav).queryByRole('link', { name: 'Addresses' })).toBeNull();
  });

  it('keeps an admin-only account out of "my orders"', async () => {
    renderApp('/account/orders', ['admin']);
    expect(await screen.findByRole('heading', { name: /don.t have access/i })).toBeInTheDocument();
  });
});
