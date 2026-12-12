import { Skeleton } from '@/components/ui/skeleton';

/** Reserved-space loading state for a whole page (no layout jump when content arrives). */
export function PageSkeleton() {
  return (
    <div className="page-wrap py-10" role="status" aria-live="polite">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="mt-4 h-5 w-96 max-w-full" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    </div>
  );
}
