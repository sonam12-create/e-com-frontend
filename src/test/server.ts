import { setupServer } from 'msw/node';

/** MSW server; tests add handlers with `server.use(...)`. Base URL: VITE_API_URL (vite.config). */
export const server = setupServer();
export const API = 'http://api.test';
