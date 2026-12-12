import { Link } from 'react-router';

import { cn } from '@/lib/utils';

/** Logo: the name set in the display serif, with a clay full stop. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      aria-label="Bazario home"
      className={cn('inline-flex min-h-11 shrink-0 items-center', className)}
    >
      <span aria-hidden className="font-display text-2xl leading-none tracking-tight">
        Bazario<span className="text-clay">.</span>
      </span>
    </Link>
  );
}
