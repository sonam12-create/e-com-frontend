import { Search } from 'lucide-react';
import { useId, useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** Header search: submits to the catalogue with `?search=` (the catalogue owns the debounce). */
export function HeaderSearch({ className, onDone }: { className?: string; onDone?: () => void }) {
  const navigate = useNavigate();
  const id = useId();
  const [value, setValue] = useState('');

  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = value.trim();
    void navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    onDone?.();
  };

  return (
    <form role="search" onSubmit={submit} className={cn('relative', className)}>
      <label htmlFor={id} className="sr-only">
        Search the shop
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id={id}
        type="search"
        value={value}
        maxLength={100}
        onChange={(e) => {
          setValue(e.target.value);
        }}
        placeholder="Search lamps, linen, ceramics…"
        className="bg-card pl-9"
      />
    </form>
  );
}
