import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';
import { nextCatalogueParams } from '@/pages/shop/catalogue-params';

/**
 * The store's one search box. Elsewhere it submits to `/shop?search=`. On the catalogue it filters
 * as you type: the URL updates 300 ms after typing pauses, keeping the other filters and going
 * back to page 1.
 */
export function HeaderSearch({ className, onDone }: { className?: string; onDone?: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const onShop = pathname === '/shop';
  const id = useId();

  const current = onShop ? (params.get('search') ?? '') : '';
  const [value, setValue] = useState(current);
  const [synced, setSynced] = useState(current);
  if (current !== synced) {
    setSynced(current);
    setValue(current);
  }

  const typed = useRef(false);
  const debounced = useDebouncedValue(value.trim(), 300);
  useEffect(() => {
    if (!onShop || !typed.current || debounced === current) return;
    setParams(nextCatalogueParams(params, { search: debounced }), { replace: true });
    // Only a pause in typing should update the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = value.trim();
    if (onShop) setParams(nextCatalogueParams(params, { search: q }));
    else void navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    onDone?.();
  };

  return (
    <form role="search" onSubmit={submit} className={cn('flex', className)}>
      <label htmlFor={id} className="sr-only">
        Search Bazario
      </label>
      <Input
        id={id}
        type="search"
        value={value}
        maxLength={100}
        onChange={(e) => {
          typed.current = true;
          setValue(e.target.value);
        }}
        placeholder="Search for products, brands and more"
        className="rounded-r-none border-r-0 bg-card"
      />
      <Button
        type="submit"
        variant="default"
        size="icon"
        className="rounded-l-none"
        aria-label="Search"
      >
        <Search aria-hidden className="size-5" />
      </Button>
    </form>
  );
}
