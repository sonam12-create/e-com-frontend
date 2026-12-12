import { defineConfig } from '@playwright/test';

/*
  End-to-end flows against the REAL backend (start it first: `npm run dev` in ../backend, seeded).
  Uses the installed Chrome (E2E_CHANNEL=msedge for Edge, or "chromium" after
  `npx playwright install chromium`). One worker: the API allows 100 requests a minute per IP.
*/
const channel = process.env.E2E_CHANNEL ?? 'chrome';
const browser = channel === 'chromium' ? {} : { channel };

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...browser,
  },
  projects: [
    {
      name: 'flows',
      testIgnore: /screenshots\.spec\.ts/,
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      // `npm run shots`: README screenshots at 390 and 1440 into docs/screenshots.
      name: 'screenshots',
      testMatch: /screenshots\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
