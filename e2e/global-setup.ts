import { API } from './helpers.ts';

/**
 * Fails fast when the backend isn't running, and warns when its rate limits are on: the whole
 * suite sends more than the API's 100 requests a minute per IP. Start the backend for e2e with
 * RATE_LIMIT_ENABLED=false (the backend's own tests use the same switch).
 */
export default async function globalSetup() {
  let res: Response;
  try {
    res = await fetch(`${API}/categories?limit=1`);
  } catch (err) {
    throw new Error(
      `The API at ${API} is not reachable (${String(err)}). Start it first: cd ../backend && npm run dev`,
      { cause: err },
    );
  }
  if (!res.ok) throw new Error(`The API answered ${String(res.status)} to GET /categories.`);
  if (res.headers.has('x-ratelimit-limit')) {
    console.warn(
      '[e2e] The API has rate limits on: a full run may hit 429s. For e2e, start it with ' +
        'RATE_LIMIT_ENABLED=false (see README).',
    );
  }
}
