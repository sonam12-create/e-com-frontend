import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2, ShoppingBag, Store } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import type { z } from 'zod';

import { useAuth } from '@/auth/auth-context';
import { safeNext } from '@/auth/paths';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { applyFieldErrors, isApiError, useRetryCountdown } from '@/lib/errors';
import { cn } from '@/lib/utils';

import { AuthLayout } from './auth-layout';
import { FormAlert } from './form-alert';
import { registerSchema } from './register-schema';

type Values = z.infer<typeof registerSchema>;

const ROLES = [
  {
    value: 'customer',
    title: 'I want to buy',
    body: 'Fill a cart from any seller and track every order.',
    icon: ShoppingBag,
  },
  {
    value: 'seller',
    title: 'I want to sell',
    body: 'List products with a price and stock, and fulfil orders.',
    icon: Store,
  },
] as const;

export default function RegisterPage() {
  const { register } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'), '');
  const form = useForm<Values>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: params.get('role') === 'seller' ? 'seller' : 'customer',
    },
  });
  const submit = useMutation({
    mutationFn: register,
    meta: { toastError: false },
    onError: (error) => {
      if (isApiError(error, 409)) {
        form.setError('email', { type: 'server', message: error.message });
        return;
      }
      applyFieldErrors(error, form.setError, ['name', 'email', 'password', 'role']);
    },
  });
  const retryIn = useRetryCountdown(submit.error);
  const { errors } = form.formState;
  // A 409 or field errors are shown under their fields; only other errors go in the alert.
  const formError =
    submit.error &&
    !isApiError(submit.error, 409) &&
    !(isApiError(submit.error, 400) && Object.keys(errors).length > 0)
      ? submit.error
      : null;

  useEffect(() => {
    document.title = 'Create an account · Bazario';
  }, []);

  return (
    <AuthLayout
      title="Create your account"
      intro={
        <>
          One account for buying and selling.{' '}
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'}
          >
            Sign in instead
          </Link>{' '}
          if you have one.
        </>
      }
    >
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit((values) => {
          submit.mutate({ ...values, email: values.email.trim() });
        })}
      >
        <FormAlert error={formError} retryIn={retryIn} />

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">What brings you here</legend>
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={field.onChange}
                className="grid gap-3 sm:grid-cols-2"
              >
                {ROLES.map((r) => (
                  <Label
                    key={r.value}
                    htmlFor={`role-${r.value}`}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-4 font-normal transition-colors hover:border-primary/60',
                      field.value === r.value && 'border-primary ring-1 ring-primary',
                    )}
                  >
                    <RadioGroupItem id={`role-${r.value}`} value={r.value} className="mt-1" />
                    <span className="grid gap-1">
                      <span className="flex items-center gap-2 font-semibold">
                        <r.icon aria-hidden className="size-4" />
                        {r.title}
                      </span>
                      <span className="text-sm text-muted-foreground">{r.body}</span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
            )}
          />
        </fieldset>

        <FormField label="Name" error={errors.name?.message}>
          <Input autoComplete="name" {...form.register('name')} />
        </FormField>
        <FormField label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" {...form.register('email')} />
        </FormField>
        <FormField label="Password" hint="8 to 72 characters." error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" {...form.register('password')} />
        </FormField>

        <Button type="submit" size="lg" disabled={submit.isPending || retryIn > 0}>
          {submit.isPending && <Loader2 aria-hidden className="animate-spin" />}
          Create my account
        </Button>
      </form>
    </AuthLayout>
  );
}
