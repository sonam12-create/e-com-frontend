import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { BOOKS, KITCHEN, makeProduct, makeSession, page } from '@/test/fixtures';
import { renderApp } from '@/test/render-app';
import { API, server } from '@/test/server';

const PRESS = makeProduct();
const notFound = () =>
  HttpResponse.json(
    { error: { code: 'NOT_FOUND', message: 'Product not found' } },
    { status: 404 },
  );

function catalogueApi() {
  const productUrls: URL[] = [];
  server.use(
    http.get(`${API}/categories`, () => HttpResponse.json(page([BOOKS, KITCHEN], 1, 50))),
    http.get(`${API}/products`, ({ request }) => {
      productUrls.push(new URL(request.url));
      return HttpResponse.json(page([PRESS], 1, 12, 1));
    }),
  );
  return productUrls;
}

describe('home', () => {
  it('shows live counts, category tiles and searches from the header', async () => {
    server.use(
      http.get(`${API}/categories`, () => HttpResponse.json(page([BOOKS, KITCHEN], 1, 50))),
      http.get(`${API}/products`, ({ request }) => {
        const q = new URL(request.url).searchParams;
        if (q.get('maxPrice') === '200') return HttpResponse.json(page([PRESS], 1, 12, 7));
        return HttpResponse.json(page([PRESS], 1, 12, 42));
      }),
    );
    const { router } = renderApp('/');
    expect(
      await screen.findByRole('heading', { level: 1, name: /Independent sellers/ }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Shop 42 products from independent sellers/),
    ).toBeInTheDocument();
    expect(await screen.findByText('7 products at ₹200 or less')).toBeInTheDocument();
    const tiles = screen.getByRole('region', { name: 'Shop by category' });
    expect(within(tiles).getByRole('link', { name: 'Home & Kitchen' })).toHaveAttribute(
      'href',
      `/shop?categoryId=${KITCHEN.id}`,
    );
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search Bazario' }),
      'kettle{Enter}',
    );
    await waitFor(() => {
      expect(router.state.location.search).toBe('?search=kettle');
    });
  });
});

describe('catalogue', () => {
  it('sends the URL filters to the API and names the category', async () => {
    const urls = catalogueApi();
    renderApp(`/shop?categoryId=${KITCHEN.id}&sort=price_asc&page=2`);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Home & Kitchen' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('French Press 1L')).toBeInTheDocument();
    const q = urls[0]?.searchParams;
    expect(q?.get('categoryId')).toBe(KITCHEN.id);
    expect(q?.get('sort')).toBe('price_asc');
    expect(q?.get('page')).toBe('2');
    expect(screen.getByText('₹24.99')).toBeInTheDocument();
  });

  it('debounces the search box and resets to page 1', async () => {
    const urls = catalogueApi();
    const { router } = renderApp('/shop?page=3');
    await screen.findByText('French Press 1L');
    const box = screen.getByRole('searchbox', { name: 'Search Bazario' });
    await userEvent.type(box, 'press');
    await waitFor(() => {
      expect(urls.some((u) => u.searchParams.has('search'))).toBe(true);
    });
    expect(router.state.location.search).toBe('?search=press');
    const searches = urls.filter((u) => u.searchParams.has('search'));
    expect(searches.map((u) => u.searchParams.get('search'))).toEqual(['press']);
    expect(searches[0]?.searchParams.get('page')).toBe('1');
  });

  it('marks a product with no stock as out of stock', async () => {
    server.use(
      http.get(`${API}/categories`, () => HttpResponse.json(page([KITCHEN], 1, 50))),
      http.get(`${API}/products`, () => HttpResponse.json(page([makeProduct({ stock: 0 })]))),
    );
    renderApp('/shop');
    const link = await screen.findByRole('link', { name: 'French Press 1L' });
    const card = link.closest('li');
    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByText('Out of stock')).toBeInTheDocument();
  });
});

describe('product page', () => {
  function productApi() {
    const auth: (string | null)[] = [];
    server.use(
      http.get(`${API}/products/:id`, ({ request, params }) => {
        auth.push(request.headers.get('authorization'));
        return params.id === PRESS.id ? HttpResponse.json(PRESS) : notFound();
      }),
      http.get(`${API}/products`, () => HttpResponse.json(page([PRESS]))),
    );
    return auth;
  }

  it('loads anonymously even when signed in, and lets a customer add to cart', async () => {
    const auth = productApi();
    let body: unknown;
    server.use(
      http.post(`${API}/cart/items`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id: 'c', items: [], itemCount: 2, subtotal: '49.98' });
      }),
    );
    renderApp(`/products/${PRESS.id}`, ['customer']);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'French Press 1L' }),
    ).toBeInTheDocument();
    expect(auth.length).toBeGreaterThan(0);
    expect(auth.every((h) => h === null)).toBe(true);
    const add = await screen.findByRole('button', { name: 'Add to cart' });
    await userEvent.click(screen.getByRole('button', { name: 'One more' }));
    await userEvent.click(add);
    await waitFor(() => {
      expect(body).toEqual({ productId: PRESS.id, quantity: 2 });
    });
  });

  it('sends anonymous visitors to sign in and back', async () => {
    productApi();
    renderApp(`/products/${PRESS.id}`);
    const link = await screen.findByRole('link', { name: 'Sign in to buy' });
    expect(link).toHaveAttribute(
      'href',
      `/login?next=${encodeURIComponent(`/products/${PRESS.id}`)}`,
    );
  });

  it('hides the cart button from a seller', async () => {
    productApi();
    renderApp(`/products/${PRESS.id}`, ['seller']);
    expect(await screen.findByText(/Buying needs a customer account/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add to cart' })).not.toBeInTheDocument();
  });

  it('shows the not-found page for an unknown product', async () => {
    productApi();
    renderApp('/products/20000000-0000-4000-8000-00000000dead');
    expect(
      await screen.findByRole('heading', { name: /couldn.t find that product/ }),
    ).toBeInTheDocument();
  });

  it('lets a seller see their own inactive product with the token', async () => {
    const hidden = makeProduct({ isActive: false });
    server.use(
      http.get(`${API}/products/:id`, ({ request }) =>
        request.headers.get('authorization') ? HttpResponse.json(hidden) : notFound(),
      ),
      http.get(`${API}/products`, () => HttpResponse.json(page([]))),
    );
    renderApp(`/products/${hidden.id}`, ['seller']);
    expect(await screen.findByText(/This product is switched off/)).toBeInTheDocument();
  });
});

describe('sign in and register', () => {
  it('signs in and goes on to next', async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/auth/login`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(makeSession('access-2', ['customer']));
      }),
      http.get(`${API}/products/:id`, () => HttpResponse.json(PRESS)),
      http.get(`${API}/products`, () => HttpResponse.json(page([PRESS]))),
    );
    const { router } = renderApp(`/login?next=${encodeURIComponent(`/products/${PRESS.id}`)}`);
    await userEvent.type(await screen.findByLabelText('Email'), ' casey@example.test ');
    await userEvent.type(screen.getByLabelText('Password'), 'not-a-real-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/products/${PRESS.id}`);
    });
    expect(sent).toEqual({ email: 'casey@example.test', password: 'not-a-real-password' });
  });

  it('shows a countdown after too many attempts', async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
          { status: 429, headers: { 'Retry-After': '120' } },
        ),
      ),
    );
    renderApp('/login');
    await userEvent.type(await screen.findByLabelText('Email'), 'casey@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/try again in 2 min/i);
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });

  it('prefills the seller role and shows a taken email under its field', async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/auth/register`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(
          { error: { code: 'CONFLICT', message: 'Email is already registered' } },
          { status: 409 },
        );
      }),
    );
    renderApp('/register?role=seller');
    expect(await screen.findByRole('radio', { name: /I want to sell/ })).toBeChecked();
    await userEvent.type(screen.getByLabelText('Name'), 'Sam Seller');
    await userEvent.type(screen.getByLabelText('Email'), 'sam@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-pw');
    await userEvent.click(screen.getByRole('button', { name: 'Create my account' }));
    expect(await screen.findByText('Email is already registered')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(sent).toEqual({
      name: 'Sam Seller',
      email: 'sam@example.test',
      password: 'long-enough-pw',
      role: 'seller',
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('blocks short passwords before sending, then maps API field errors', async () => {
    let calls = 0;
    server.use(
      http.post(`${API}/auth/register`, () => {
        calls += 1;
        return HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request',
              details: [{ path: 'body.name', message: 'Name is not allowed' }],
            },
          },
          { status: 400 },
        );
      }),
    );
    renderApp('/register');
    await userEvent.type(await screen.findByLabelText('Name'), 'X');
    await userEvent.type(screen.getByLabelText('Email'), 'x@example.test');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create my account' }));
    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument();
    expect(calls).toBe(0);
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'long-enough-pw' } });
    await userEvent.click(screen.getByRole('button', { name: 'Create my account' }));
    expect(await screen.findByText('Name is not allowed')).toBeInTheDocument();
    expect(calls).toBe(1);
  });
});
