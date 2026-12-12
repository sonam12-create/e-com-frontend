import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { z } from 'zod';

import { useAuth } from '@/auth/auth-context';
import { safeNext } from '@/auth/paths';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { applyFieldErrors, useRetryCountdown } from '@/lib/errors';

import { AuthLayout } from './auth-layout';
import { FormAlert } from './form-alert';

const schema = z.object({
  email: z.email({ error: 'Write the email address you signed up with.' }),
  password: z.string().min(1, { error: 'Write your password.' }),
});
type Values = z.infer<typeof schema>;

/** On success GuestOnly sends the visitor on to `?next=` (or home). */
export default function LoginPage() {
  const { login } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'), '');
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });
  const submit = useMutation({
    mutationFn: login,
    meta: { toastError: false },
    onError: (error) => {
      applyFieldErrors(error, form.setError, ['email', 'password']);
    },
  });
  const retryIn = useRetryCountdown(submit.error);
  const { errors } = form.formState;

  useEffect(() => {
    document.title = 'Sign in · Bazario';
  }, []);

  return (
    <AuthLayout
      title="Sign in to Bazario"
      intro={
        next
          ? 'Sign in to carry on where you were.'
          : 'Your cart, orders and addresses are waiting.'
      }
    >
      <form
        noValidate
        className="grid gap-5"
        onSubmit={form.handleSubmit((values) => {
          submit.mutate({ email: values.email.trim(), password: values.password });
        })}
      >
        <FormAlert error={submit.error} retryIn={retryIn} />
        <FormField label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" autoFocus {...form.register('email')} />
        </FormField>
        <FormField label="Password" error={errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...form.register('password')} />
        </FormField>
        <Button type="submit" size="lg" disabled={submit.isPending || retryIn > 0}>
          {submit.isPending && <Loader2 aria-hidden className="animate-spin" />}
          Sign in
        </Button>
        <p className="text-sm text-muted-foreground">
          New to Bazario?{' '}
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'}
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
