import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

/** Previous / next pager with "Page x of y". Total pages = ceil(total / limit) (handoff 2). */
export function Pager({
  page,
  limit,
  total,
  onPage,
  label = 'Pages',
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (page: number) => void;
  label?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <nav aria-label={label} className="flex items-center justify-between gap-4 pt-8">
      <Button
        variant="outline"
        disabled={page <= 1}
        onClick={() => {
          onPage(page - 1);
        }}
      >
        <ChevronLeft aria-hidden />
        Previous page
      </Button>
      <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        Page {Math.min(page, pages)} of {pages}
      </p>
      <Button
        variant="outline"
        disabled={page >= pages}
        onClick={() => {
          onPage(page + 1);
        }}
      >
        Next page
        <ChevronRight aria-hidden />
      </Button>
    </nav>
  );
}
