import { Link } from 'react-router';

import { cn } from '@/lib/utils';

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      aria-label="Hearth & Co. home"
      className={cn(
        'inline-flex min-h-11 items-center font-serif text-2xl font-semibold tracking-tight',
        className,
      )}
    >
      Hearth <span className="mx-1 text-primary">&amp;</span> Co.
    </Link>
  );
}
