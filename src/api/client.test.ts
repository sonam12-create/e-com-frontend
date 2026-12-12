import { http, HttpResponse } from 'msw';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { API, server } from '@/test/server';
import { makeSession } from '@/test/fixtures';

import {
  api,
  ApiError,
  apiRaw,
  hasAccessToken,
  logout,
  qs,
  refreshSession,
  setSession,
} from './client';

describe('refresh is single-flight', () => {
  it('several parallel 401s trigger exactly one refresh, then every call is retried once', async () => {
    let refreshCalls = 0;
    const seenTokens: string[] = [];
    server.use(
      http.post(`${API}/auth/refresh`, async () => {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 20)); // keep it in flight while others pile up
        return HttpResponse.json(makeSession('fresh-token'));
      }),
      http.get(`${API}/orders`, ({ request }) => {
        const auth = request.headers.get('Authorization') ?? '';
        seenTokens.push(auth);
        return auth === 'Bearer fresh-token'
          ? HttpResponse.json({ data: [], meta: { page: 1, limit: 20, total: 0 } })
          : HttpResponse.json(
              { error: { code: 'UNAUTHORIZED', message: 'Expired' } },
              { status: 401 },
            );
      }),
    );
    setSession(makeSession('stale-token'));

    const results = await Promise.all(Array.from({ length: 5 }, () => api('/orders')));

    expect(refreshCalls).toBe(1);
    expect(results).toHaveLength(5);
    expect(seenTokens.filter((t) => t === 'Bearer stale-token')).toHaveLength(5);
    expect(seenTokens.filter((t) => t === 'Bearer fresh-token')).toHaveLength(5);
  });

  it('wraps the refresh in the cross-tab Web Lock "auth-refresh"', async () => {
    const request = vi.fn((_name: string, cb: () => Promise<unknown>) => cb());
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true });
    onTestFinished(() => {
      Reflect.deleteProperty(navigator, 'locks');
    });
    server.use(http.post(`${API}/auth/refresh`, () => HttpResponse.json(makeSession('t2'))));

    await Promise.all([refreshSession(), refreshSession(), refreshSession()]);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toBe('auth-refresh');
    expect(hasAccessToken()).toBe(true);
  });

  it('a 401 from refresh signs out and the original 401 surfaces (no retry loop)', async () => {
    let calls = 0;
    server.use(
      http.post(`${API}/auth/refresh`, () =>
        HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Invalid' } }, { status: 401 }),
      ),
      http.get(`${API}/cart`, () => {
        calls += 1;
        return HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Expired' } },
          { status: 401 },
        );
      }),
    );
    setSession(makeSession('stale'));

    await expect(api('/cart')).rejects.toMatchObject({ status: 401 });
    expect(calls).toBe(1);
    expect(hasAccessToken()).toBe(false);
  });

  it('never refreshes for anonymous calls or /auth/* calls', async () => {
    let refreshCalls = 0;
    server.use(
      http.post(`${API}/auth/refresh`, () => {
        refreshCalls += 1;
        return HttpResponse.json(makeSession());
      }),
      http.get(`${API}/products/x`, () =>
        HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'x' } }, { status: 401 }),
      ),
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
          { status: 401 },
        ),
      ),
    );
    await expect(api('/products/x', { anonymous: true })).rejects.toBeInstanceOf(ApiError);
    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toBeInstanceOf(ApiError);
    expect(refreshCalls).toBe(0);
  });
});

describe('requests and errors', () => {
  it('sends credentials, JSON and the bearer token; anonymous drops the token', async () => {
    const seen: { auth: string | null; type: string | null }[] = [];
    server.use(
      http.post(`${API}/cart/items`, ({ request }) => {
        seen.push({
          auth: request.headers.get('Authorization'),
          type: request.headers.get('Content-Type'),
        });
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    );
    setSession(makeSession('abc'));
    await api('/cart/items', { method: 'POST', body: { productId: 'p' } });
    await api('/cart/items', { method: 'POST', body: { productId: 'p' }, anonymous: true });
    expect(seen).toEqual([
      { auth: 'Bearer abc', type: 'application/json' },
      { auth: null, type: 'application/json' },
    ]);
  });

  it('204 resolves to undefined without parsing a body', async () => {
    server.use(http.delete(`${API}/cart`, () => new HttpResponse(null, { status: 204 })));
    await expect(api('/cart', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('maps validation details to form field names', async () => {
    server.use(
      http.post(`${API}/products`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'BAD_REQUEST',
              message: 'Validation failed',
              details: [
                { path: 'body.price', message: 'Bad price' },
                { path: 'query.items.0.qty', message: 'Bad qty' },
              ],
            },
          },
          { status: 400 },
        ),
      ),
    );
    const error = await api('/products', { method: 'POST', body: {} }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fieldErrors()).toEqual({
      price: 'Bad price',
      'items.0.qty': 'Bad qty',
    });
  });

  it('reads Retry-After on 429 and exposes Idempotent-Replayed via apiRaw', async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
          { status: 429, headers: { 'Retry-After': '42' } },
        ),
      ),
      http.post(`${API}/orders`, () =>
        HttpResponse.json(
          { id: 'o1' },
          { status: 201, headers: { 'Idempotent-Replayed': 'true' } },
        ),
      ),
    );
    const error = (await api('/auth/login', { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    )) as ApiError;
    expect(error.code).toBe('RATE_LIMITED');
    expect(error.retryAfterSeconds).toBe(42);

    const res = await apiRaw('/orders', { method: 'POST', body: {} });
    expect(res.headers.get('Idempotent-Replayed')).toBe('true');
  });

  it('turns a network failure into ApiError(0, NETWORK_ERROR)', async () => {
    server.use(http.get(`${API}/cart`, () => HttpResponse.error()));
    const error = (await api('/cart').catch((e: unknown) => e)) as ApiError;
    expect(error.isNetwork).toBe(true);
    expect(error.code).toBe('NETWORK_ERROR');
  });

  it('logout clears the session even when the request fails', async () => {
    server.use(http.post(`${API}/auth/logout`, () => HttpResponse.error()));
    setSession(makeSession());
    await logout();
    expect(hasAccessToken()).toBe(false);
  });

  it('qs drops empty values', () => {
    expect(qs({ page: 2, search: '', sort: undefined, isActive: false })).toBe(
      '?page=2&isActive=false',
    );
    expect(qs({})).toBe('');
  });
});
