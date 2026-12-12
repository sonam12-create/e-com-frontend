import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const API = 'http://api.test';

/**
 * MSW server; tests add handlers with `server.use(...)`, which win over these defaults.
 * Base URL: VITE_API_URL (vite.config). The only default is the header's category list, which
 * every page requests.
 */
export const server = setupServer(
  http.get(`${API}/categories`, () =>
    HttpResponse.json({ data: [], meta: { page: 1, limit: 50, total: 0 } }),
  ),
);
