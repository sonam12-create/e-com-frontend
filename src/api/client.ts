/**
 * Fetch wrapper from FRONTEND_HANDOFF.md section 5: base URL, cookies, in-memory access token,
 * single-flight refresh (shared promise in the tab + Web Lock across tabs), 204s and typed errors.
 * Additions: proactive refresh at `expiresIn - 60` s, logout/login broadcast to other tabs,
 * network failures surfaced as `ApiError(0, 'NETWORK_ERROR')` so callers can retry safely.
 */
import type { ErrorDetail, Session } from './types';

const API_URL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetail[];
  readonly retryAfterSeconds: number | undefined;

  constructor(
    status: number,
    code: string,
    message: string,
    details: ErrorDetail[] = [],
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  /** `{ price: "Must be ...", "items.0.qty": "..." }` for React Hook Form's setError. */
  fieldErrors(): Record<string, string> {
    return Object.fromEntries(
      this.details.map((d) => [d.path.replace(/^(body|query|params)\./, ''), d.message]),
    );
  }

  get isNetwork() {
    return this.status === 0;
  }
}

let accessToken: string | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
let refreshInFlight: Promise<Session | null> | null = null;
const listeners = new Set<(session: Session | null) => void>();

type AuthMessage = { type: 'logout' } | { type: 'login' };
const channel: BroadcastChannel | null =
  typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('auth');

export function onSessionChange(fn: (session: Session | null) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Proactive refresh one minute before the access token expires. */
function scheduleRefresh(session: Session | null) {
  clearTimeout(refreshTimer);
  refreshTimer = undefined;
  if (!session) return;
  const ms = Math.max(session.expiresIn - 60, 5) * 1000;
  refreshTimer = setTimeout(() => {
    void refreshSession().catch(() => undefined);
  }, ms);
}

export function setSession(session: Session | null) {
  accessToken = session?.accessToken ?? null;
  scheduleRefresh(session);
  listeners.forEach((fn) => {
    fn(session);
  });
}

export function hasAccessToken() {
  return accessToken !== null;
}

async function doRefresh(): Promise<Session | null> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/refresh`, { method: 'POST', credentials: 'include' });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the shop. Check your connection.');
  }
  if (res.status === 401) {
    setSession(null);
    return null;
  }
  if (!res.ok) {
    // 429 / 5xx: the session may still be valid; keep it and surface the error.
    throw await toApiError(res);
  }
  const session = (await res.json()) as Session;
  setSession(session);
  return session;
}

/** One refresh at a time: in this tab (shared promise) and across tabs (Web Lock). */
export function refreshSession(): Promise<Session | null> {
  refreshInFlight ??= (async () => {
    try {
      if (typeof navigator !== 'undefined' && 'locks' in navigator) {
        return await navigator.locks.request('auth-refresh', doRefresh);
      }
      return await doRefresh();
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function toApiError(res: Response): Promise<ApiError> {
  const payload = (await res.json().catch(() => null)) as {
    error?: { code?: string; message?: string; details?: ErrorDetail[] };
  } | null;
  const e = payload?.error;
  const retryAfter = res.headers.get('Retry-After');
  return new ApiError(
    res.status,
    e?.code ?? 'HTTP_ERROR',
    e?.message ?? (res.statusText || 'Something went wrong'),
    e?.details ?? [],
    retryAfter ? Number(retryAfter) : undefined,
  );
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Skip the Authorization header (public pages, login, register). */
  anonymous?: boolean;
}

export interface ApiResponse<T> {
  data: T;
  headers: Headers;
  status: number;
}

/** Like `api` but also returns status and headers (e.g. `Idempotent-Replayed`). */
export async function apiRaw<T>(
  path: string,
  options: RequestOptions = {},
  retried = false,
): Promise<ApiResponse<T>> {
  const { body, anonymous, headers: extraHeaders, ...init } = options;
  const headers = new Headers(extraHeaders);
  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!anonymous && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the shop. Check your connection.');
  }

  if (res.status === 401 && !anonymous && !retried && !path.startsWith('/auth/')) {
    const session = await refreshSession().catch(() => null);
    if (session) return apiRaw<T>(path, options, true);
  }
  if (res.status === 204) return { data: undefined as T, headers: res.headers, status: 204 };
  if (!res.ok) throw await toApiError(res);
  return { data: (await res.json()) as T, headers: res.headers, status: res.status };
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await apiRaw<T>(path, options)).data;
}

/** Builds `?a=1&b=x`, dropping undefined/empty values. */
export function qs(params: object = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : '';
}

// Auth helpers
export function startSession(session: Session) {
  setSession(session);
  channel?.postMessage({ type: 'login' } satisfies AuthMessage);
  return session;
}

export async function logout() {
  try {
    await api<undefined>('/auth/logout', { method: 'POST', anonymous: true });
  } catch {
    // Always clear locally, even if the call fails.
  } finally {
    setSession(null);
    channel?.postMessage({ type: 'logout' } satisfies AuthMessage);
  }
}

if (channel) {
  channel.onmessage = (event: MessageEvent<AuthMessage>) => {
    if (event.data.type === 'logout') setSession(null);
    // Another tab signed in: the cookie is new, so pick up a session here too.
    if (event.data.type === 'login' && !accessToken) void refreshSession().catch(() => undefined);
  };
}

/** Test-only: reset module state between tests. */
export function __resetClientForTests() {
  clearTimeout(refreshTimer);
  refreshTimer = undefined;
  accessToken = null;
  refreshInFlight = null;
  listeners.clear();
}
