import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { usersApi } from '@/api/endpoints';
import type { User } from '@/api/types';
import { useAuth } from '@/auth/auth-context';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/money';

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Write the name to show on your orders.' })
    .max(100, { error: 'Keep the name under 100 characters.' }),
});
type NameValues = z.infer<typeof nameSchema>;

const ROLE_LABEL = { customer: 'Customer', seller: 'Seller', admin: 'Admin' } as const;

export default function ProfilePage() {
  const { user } = useAuth();
  useEffect(() => {
    document.title = 'Profile · Bazario';
  }, []);
  if (!user) return null;
  return <Profile user={user} />;
}

function Profile({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const form = useForm<NameValues>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: user.name },
  });
  const rename = useMutation({
    mutationFn: (name: string) => usersApi.rename(user.id, name),
    meta: { toastError: false },
    onSuccess: (updated) => {
      updateUser(updated);
      form.reset({ name: updated.name });
      toast.success('Your name is updated');
    },
    onError: (err) => {
      if (!applyFieldErrors(err, form.setError, ['name'])) {
        form.setError('root', { message: errorMessage(err) });
      }
    },
  });
  const { errors, isDirty } = form.formState;

  return (
    <div className="grid max-w-2xl gap-12">
      <section aria-labelledby="name-heading">
        <h1 id="name-heading" className="type-h3">
          Your name
        </h1>
        <p className="mt-2 text-sm text-ink-muted">Shown on your orders and to sellers.</p>
        <form
          noValidate
          className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start"
          onSubmit={(e) =>
            void form.handleSubmit(({ name }) => {
              rename.mutate(name);
            })(e)
          }
        >
          <FormField label="Name" error={errors.name?.message} className="flex-1">
            <Input autoComplete="name" {...form.register('name')} />
          </FormField>
          <Button type="submit" className="sm:mt-6.5" disabled={!isDirty || rename.isPending}>
            {rename.isPending && <Loader2 aria-hidden className="animate-spin" />}
            Save name
          </Button>
        </form>
        {errors.root?.message && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
      </section>

      <section aria-labelledby="details-heading">
        <h2 id="details-heading" className="type-h3">
          Account details
        </h2>
        <dl className="mt-6 border-t text-sm">
          <div className="grid grid-cols-[8rem_1fr] gap-4 border-b py-4">
            <dt className="text-ink-muted">Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="grid grid-cols-[8rem_1fr] gap-4 border-b py-4">
            <dt className="text-ink-muted">Account type</dt>
            <dd>{user.roles.map((r) => ROLE_LABEL[r]).join(', ')}</dd>
          </div>
          <div className="grid grid-cols-[8rem_1fr] gap-4 border-b py-4">
            <dt className="text-ink-muted">Member since</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-ink-subtle">
          Email and password can't be changed here yet.
        </p>
      </section>
    </div>
  );
}
