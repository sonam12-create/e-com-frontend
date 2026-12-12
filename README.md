# Bazario — frontend

The web shop for the [e-commerce backend](../backend): a marketplace of independent sellers with
one cart, priced in Indian rupees. Shoppers browse, search and check out; sellers list products and
fulfil orders; admins manage users, categories and every order.

React 19 · TypeScript (strict) · Vite · React Router 7 · TanStack Query 5 · React Hook Form + zod ·
Tailwind CSS v4 + shadcn/ui · Vitest + Testing Library + MSW · Playwright + axe.

| Home (1440)                                             | Product (390)                                               | Checkout (390)                                           |
| ------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| ![Home page at 1440 px](docs/screenshots/home-1440.jpg) | ![Product page at 390 px](docs/screenshots/product-390.jpg) | ![Checkout at 390 px](docs/screenshots/checkout-390.jpg) |

More in [docs/screenshots](docs/screenshots): every main screen at 390 and 1440 px.

## Setup

Requirements: Node 22, and the backend running on `http://localhost:3000`.

1. **Backend** (in `../backend`): start Postgres and Redis, migrate, seed, run. Its local `.env`
   needs `CORS_ORIGINS=http://localhost:5173`, or the browser blocks every call.

   ```sh
   docker compose up -d postgres redis
   npm run migration:run && npm run seed   # optional: npm run seed:demo for 1000 demo users
   npm run dev
   ```

2. **Frontend** (this folder):

   ```sh
   npm ci
   cp .env.example .env.local   # VITE_API_URL=http://localhost:3000
   npm run dev                  # http://localhost:5173
   ```

   Open `http://localhost:5173`, **not** `127.0.0.1`: the refresh cookie is `SameSite=Strict`
   and only travels between `localhost` origins.

## Scripts

| Script                      | What it does                                                                   |
| --------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`               | Dev server on `localhost:5173` (strict port)                                   |
| `npm run build` / `preview` | Typecheck + production build / serve it on 4173                                |
| `npm run lint` / `format`   | ESLint (strict type-checked) + Prettier check / write                          |
| `npm run typecheck`         | `tsc -b`                                                                       |
| `npm test`                  | Unit and page tests (Vitest, jsdom, MSW): 56 tests                             |
| `npm run test:e2e`          | Playwright flows against the real backend, plus an axe scan of every main page |
| `npm run shots`             | Retakes the README screenshots into `docs/screenshots`                         |
| `npm run gen:api`           | Regenerates request types from the live OpenAPI spec                           |

### End-to-end tests

They drive the real app and the real API in your installed Chrome (`E2E_CHANNEL=msedge` for
Edge). They register their own throwaway `*@example.test` accounts.

- **Rate limits:** a full run sends more than the API's 100 requests a minute per IP. Start the
  backend for e2e with `RATE_LIMIT_ENABLED=false` (the setup warns when limits are on).
- **Admin flow:** sign-up can't create an admin, so `admin.spec.ts` uses an existing one given at
  run time and is skipped without it. Set `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` in your shell
  (never in a file in this repo). It changes roles only on a throwaway user it creates.

Flows: customer registers → searches → adds to cart → checks out (address entered inline) →
cancels; seller creates a product → sees it in the shop → a buyer orders it → the seller finds it in
Orders to fulfil and marks it paid → switches the product off → deletes it; admin
gives a user the seller role. The axe scan checks WCAG 2.2 A/AA rules on 15 pages (18 with admin).

## Deploy to Vercel (free)

Deploy the API first (see the backend README). Then on Vercel: _Add New → Project_, import this
repository (for example as `bazario`), add the environment variable `VITE_API_URL` = `/api`, and
deploy. [vercel.json](vercel.json) builds with Vite, serves `index.html` for every app route, and
proxies `/api/*` to the API on the server side, so the browser talks to one origin and the
`SameSite=Strict` refresh cookie works in every browser.

- If the API project is not at `https://bazario-api.vercel.app`, change the `/api/:path*`
  destination in `vercel.json` and push.
- Set the API's `CORS_ORIGINS` to this site's URL and its `REFRESH_COOKIE_PATH` to `/api/auth`.
- Local development is unchanged: Vite on `localhost:5173` calls `VITE_API_URL` directly.

## How it works

- **Auth.** The access token lives only in memory; the refresh token is the API's httpOnly
  cookie. On load the app refreshes once; it refreshes again 60 s before expiry and once on a
  `401`, then retries the request once. Refreshes are single-flight inside a tab and across tabs
  (`navigator.locks`), because two parallel refreshes look like token theft and revoke the
  session. Sign-in and sign-out are broadcast to other tabs.
- **Money** stays a string from the API and is only formatted (`formatMoney`, en-IN). The browser
  never adds prices up: cart and order totals come from the server.
- **Checkout** sends an `Idempotency-Key` per attempt and reuses it after a network error or
  "still processing", so pressing Place order twice never creates two orders.
- **Errors.** API field errors land under their form fields; `429` shows a countdown from
  `Retry-After` and never retries by itself.
- **Roles.** Pages are guarded by role in the router (`RequireAuth`), and the menus only show what
  the account can do; the server checks again on every call. Only customers have a cart, orders
  and addresses.
- **Design.** Every colour, font and size is a token in `src/styles.css` (text contrast ≥ 4.5:1).
  Products have no photos in the API, so they get a designed tile with their initials; the
  department photographs are credited stand-ins from Wikimedia Commons (`/credits`).

## Folder map

```
src/
  api/          fetch client (auth, refresh, errors), typed endpoints, types
  auth/         AuthProvider, useAuth, route guards
  components/   shared UI (layout, product card, forms, order view) + ui/ (shadcn)
  hooks/        data hooks over TanStack Query
  lib/          query client and keys, errors, money, orders, form schemas
  pages/        one folder per area: home, shop, product, auth, cart, checkout,
                account, seller, admin, errors (+ page tests)
  routes.tsx    every route, lazy-loaded
e2e/            Playwright flows, axe scan, screenshot script
```

## Known limits (from the API)

The backend has no product images, payments, password change or reset, or a way to list a
seller's switched-off products. The app designs around these instead of faking them: products
get a designed tile, and products switched off during a visit stay listed until sign-out.
Sellers work from **Orders to fulfil**, every order containing their products
(`GET /orders/selling`).
