import { Loader2, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { Address } from '@/api/types';
import { AddressForm } from '@/components/address-form';
import { AddressLines } from '@/components/address-lines';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAddresses, useAddressMutations } from '@/hooks/use-addresses';
import { errorMessage } from '@/lib/errors';

const MAX_ADDRESSES = 20;

/** Address book: default first. Every change refetches the list (the server moves the default). */
export default function AddressesPage() {
  const addresses = useAddresses();
  const m = useAddressMutations();
  const [editing, setEditing] = useState<string | null>(null); // an address id, 'new', or null

  useEffect(() => {
    document.title = 'Addresses · Bazario';
  }, []);

  const list = addresses.data ?? [];
  const full = list.length >= MAX_ADDRESSES;

  return (
    <div className="grid max-w-3xl gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-h3">Addresses</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your default address is chosen first at checkout. You can keep up to {MAX_ADDRESSES}.
          </p>
        </div>
        {editing !== 'new' && (
          <Button
            variant="outline"
            disabled={full || addresses.isPending}
            onClick={() => {
              setEditing('new');
            }}
          >
            <Plus aria-hidden />
            Add an address
          </Button>
        )}
      </div>

      {editing === 'new' && (
        <section aria-label="New address" className="rounded-sm border p-5 sm:p-6">
          <p className="mb-5 font-medium">New address</p>
          <AddressForm
            submitLabel="Save address"
            offerDefault={list.length > 0}
            onSave={async (input) => {
              await m.create.mutateAsync(input);
              toast.success('Address saved');
              setEditing(null);
            }}
            onCancel={() => {
              setEditing(null);
            }}
          />
        </section>
      )}

      {addresses.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : addresses.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(addresses.error)}
        </p>
      ) : list.length === 0 && editing !== 'new' ? (
        <div className="rounded-sm border border-dashed p-10 text-center">
          <p className="type-h3">No addresses yet</p>
          <p className="mt-2 text-sm text-ink-muted">
            Add one now, or when you check out. The first one becomes your default.
          </p>
        </div>
      ) : (
        <ul role="list" className="grid gap-4 sm:grid-cols-2">
          {list.map((a) =>
            editing === a.id ? (
              <li key={a.id} className="rounded-sm border p-5 sm:col-span-2 sm:p-6">
                <p className="mb-5 font-medium">Edit address</p>
                <AddressForm
                  address={a}
                  submitLabel="Save changes"
                  onSave={async (input) => {
                    await m.update.mutateAsync({ id: a.id, input });
                    toast.success('Address updated');
                    setEditing(null);
                  }}
                  onCancel={() => {
                    setEditing(null);
                  }}
                />
              </li>
            ) : (
              <AddressCard
                key={a.id}
                address={a}
                busy={
                  (m.setDefault.isPending && m.setDefault.variables === a.id) ||
                  (m.remove.isPending && m.remove.variables === a.id)
                }
                onEdit={() => {
                  setEditing(a.id);
                }}
                onDefault={() => {
                  m.setDefault.mutate(a.id);
                }}
                onRemove={() => {
                  m.remove.mutate(a.id, { onSuccess: () => toast.success('Address deleted') });
                }}
              />
            ),
          )}
        </ul>
      )}
    </div>
  );
}

function AddressCard({
  address: a,
  busy,
  onEdit,
  onDefault,
  onRemove,
}: {
  address: Address;
  busy: boolean;
  onEdit: () => void;
  onDefault: () => void;
  onRemove: () => void;
}) {
  const title = a.label ?? a.recipientName;
  return (
    <li className="flex flex-col gap-4 rounded-sm border p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-ink-subtle uppercase">
          {a.label ?? 'Address'}
        </p>
        {a.isDefault && (
          <span className="rounded-full bg-paper-sunk px-2.5 py-0.5 text-xs font-medium">
            Default
          </span>
        )}
      </div>
      <AddressLines address={a} />
      <div className="mt-auto flex flex-wrap gap-1 border-t pt-3">
        <Button variant="ghost" size="sm" disabled={busy} onClick={onEdit}>
          Edit<span className="sr-only"> {title}</span>
        </Button>
        {!a.isDefault && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={onDefault}>
            Set as default<span className="sr-only"> ({title})</span>
          </Button>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" disabled={busy} className="text-destructive">
              {busy && <Loader2 aria-hidden className="animate-spin" />}
              Delete<span className="sr-only"> {title}</span>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this address?</AlertDialogTitle>
              <AlertDialogDescription>
                {a.recipientName}, {a.line1}, {a.city}.{' '}
                {a.isDefault
                  ? 'It is your default: your oldest other address becomes the default.'
                  : 'Past orders keep their own copy of the address.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction onClick={onRemove}>Delete address</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}
