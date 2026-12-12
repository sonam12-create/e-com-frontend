/*
  Fulfilment. Sellers can't LIST orders that contain their products (handoff 9), so an order is
  opened by its id, kept in the URL (?order=) so it can be bookmarked or shared.
*/
import { Info, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

import { FormField } from '@/components/form-field';
import { OrderView } from '@/components/order-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { parseOrderId } from '@/lib/orders';

export default function FulfilmentPage() {
  const [params, setParams] = useSearchParams();
  const current = parseOrderId(params.get('order') ?? '');
  const [value, setValue] = useState(current ?? '');
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    document.title = 'Fulfil an order · Bazario';
  }, []);

  return (
    <div className="grid gap-10">
      <div>
        <h1 className="type-h3">Fulfil an order</h1>
        <p className="mt-3 flex gap-2 rounded-sm bg-card p-4 text-sm text-ink-muted">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          Bazario can't list your orders yet. Open one with the full order number the buyer or an
          admin gives you, then move it forward: paid, shipped, delivered.
        </p>
        <form
          noValidate
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start"
          onSubmit={(e) => {
            e.preventDefault();
            const id = parseOrderId(value);
            if (!id) {
              setError('Paste the full order number: 36 characters, like 3f2a…-…-…-…-….');
              return;
            }
            setError(undefined);
            setParams({ order: id });
          }}
        >
          <FormField label="Order number" error={error} className="flex-1">
            <Input
              value={value}
              autoComplete="off"
              spellCheck={false}
              placeholder="e.g. b4013d38-4ac2-488f-872a-d6edc74480a2"
              onChange={(e) => {
                setValue(e.target.value);
              }}
            />
          </FormField>
          <Button type="submit" className="sm:mt-6.5">
            <Search aria-hidden />
            Open order
          </Button>
        </form>
      </div>

      {current && <OrderView key={current} id={current} manage />}
    </div>
  );
}
