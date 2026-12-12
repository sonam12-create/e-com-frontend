import { useEffect, useState } from 'react';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { ApiError } from '@/api/client';

/** User-facing message for any error (the API's `message` is safe to show). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'RATE_LIMITED' && error.retryAfterSeconds) {
      return `Too many attempts. Try again in ${formatWait(error.retryAfterSeconds)}.`;
    }
    if (error.status >= 500) return 'Something went wrong on our side. Please try again.';
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

export function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

export const isApiError = (e: unknown, status?: number): e is ApiError =>
  e instanceof ApiError && (status === undefined || e.status === status);

/**
 * Maps API validation `details` onto form fields (`body.price` → `price`).
 * Returns true when at least one field error was set; otherwise show `errorMessage` instead.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields: readonly Path<T>[],
): boolean {
  if (!(error instanceof ApiError) || error.details.length === 0) return false;
  let applied = false;
  for (const [name, message] of Object.entries(error.fieldErrors())) {
    if ((knownFields as readonly string[]).includes(name)) {
      setError(name as Path<T>, { type: 'server', message });
      applied = true;
    }
  }
  return applied;
}

/**
 * Seconds left until a 429 can be retried, counting down from `Retry-After`.
 * Never retries on its own: the UI just disables the action until it reaches 0.
 */
export function useRetryCountdown(error: unknown): number {
  const retryAfter =
    error instanceof ApiError && error.code === 'RATE_LIMITED' ? (error.retryAfterSeconds ?? 0) : 0;
  const [state, setState] = useState({ error, left: retryAfter });
  if (state.error !== error) setState({ error, left: retryAfter });

  useEffect(() => {
    if (state.left <= 0) return;
    const t = setTimeout(() => {
      setState((s) => ({ ...s, left: s.left - 1 }));
    }, 1000);
    return () => {
      clearTimeout(t);
    };
  }, [state.left]);

  return state.error === error ? state.left : retryAfter;
}
