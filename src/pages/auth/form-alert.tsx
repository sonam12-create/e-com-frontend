import { AlertCircle, Clock } from 'lucide-react';

import { errorMessage, formatWait } from '@/lib/errors';

/** Form-level error. A 429 shows a live countdown from Retry-After instead of the raw message. */
export function FormAlert({ error, retryIn }: { error: unknown; retryIn: number }) {
  if (!error) return null;
  const limited = retryIn > 0;
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm"
    >
      {limited ? (
        <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
      ) : (
        <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
      )}
      <p>
        {limited
          ? `Too many attempts. You can try again in ${formatWait(retryIn)}.`
          : errorMessage(error)}
      </p>
    </div>
  );
}
