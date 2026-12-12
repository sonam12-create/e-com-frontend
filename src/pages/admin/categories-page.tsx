/*
  Categories (admin): add, rename / change slug, delete. A category that still has products
  can't be deleted: the API answers 409 and its message is shown.
*/
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { categoriesApi } from '@/api/endpoints';
import type { Category, CategoryInput } from '@/api/types';
import { FormField } from '@/components/form-field';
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
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Give the category a name.' })
    .max(100, { error: 'Keep the name under 100 characters.' }),
  slug: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v), {
      error: 'Lowercase letters, digits and single hyphens, like home-kitchen.',
    }),
});
type CategoryValues = z.infer<typeof categorySchema>;

const LIST = { limit: 50 };

function useCategoryMutations() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['categories'] });
  return {
    create: useMutation({
      mutationFn: (input: CategoryInput) => categoriesApi.create(input),
      onSuccess: refresh,
      meta: { toastError: false },
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: string; input: Partial<CategoryInput> }) =>
        categoriesApi.update(id, input),
      onSuccess: () => {
        void refresh();
        // Product payloads embed the category name.
        void queryClient.invalidateQueries({ queryKey: ['products'] });
      },
      meta: { toastError: false },
    }),
    // A 409 ("Category still has products") is shown above the list.
    remove: useMutation({
      mutationFn: (c: Category) => categoriesApi.remove(c.id),
      onSuccess: (_v, c) => {
        void refresh();
        toast.success(`${c.name} is deleted`);
      },
      meta: { toastError: false },
    }),
  };
}

export default function AdminCategoriesPage() {
  const categories = useQuery({
    queryKey: queryKeys.categories(LIST),
    queryFn: ({ signal }) => categoriesApi.list(LIST, signal),
  });
  const m = useCategoryMutations();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Categories · Bazario';
  }, []);

  return (
    <div className="grid max-w-3xl gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-h3">Categories</h1>
          <p className="mt-2 text-sm text-ink-muted">
            The slug is the category's name in web addresses. Leave it empty to make one from the
            name.
          </p>
        </div>
        {!adding && (
          <Button
            variant="outline"
            onClick={() => {
              setAdding(true);
            }}
          >
            <Plus aria-hidden />
            Add a category
          </Button>
        )}
      </div>

      {adding && (
        <section aria-label="New category" className="rounded-sm border p-5 sm:p-6">
          <CategoryForm
            submitLabel="Add category"
            onSave={async (input) => {
              const c = await m.create.mutateAsync(input);
              toast.success(`${c.name} is added`);
              setAdding(false);
            }}
            onCancel={() => {
              setAdding(false);
            }}
          />
        </section>
      )}

      {m.remove.isError && (
        <p role="alert" className="rounded-sm border border-destructive/40 p-4 text-sm">
          <span className="font-medium text-destructive">
            Couldn't delete {m.remove.variables.name}:
          </span>{' '}
          {errorMessage(m.remove.error)}
        </p>
      )}

      {categories.isPending ? (
        <div className="grid gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : categories.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(categories.error)}
        </p>
      ) : (
        <ul role="list" aria-label="Categories" className="border-t">
          {categories.data.data.map((c) =>
            editing === c.id ? (
              <li key={c.id} className="border-b py-5">
                <CategoryForm
                  category={c}
                  submitLabel="Save changes"
                  onSave={async (input) => {
                    await m.update.mutateAsync({ id: c.id, input });
                    toast.success('Category updated');
                    setEditing(null);
                  }}
                  onCancel={() => {
                    setEditing(null);
                  }}
                />
              </li>
            ) : (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
              >
                <div>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-ink-subtle">/{c.slug}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditing(c.id);
                    }}
                  >
                    Edit<span className="sr-only"> {c.name}</span>
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        disabled={m.remove.isPending && m.remove.variables.id === c.id}
                      >
                        Delete<span className="sr-only"> {c.name}</span>
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {c.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Only an empty category can be deleted. If products still use it, move or
                          delete them first.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            m.remove.mutate(c);
                          }}
                        >
                          Delete category
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}

function CategoryForm({
  category,
  submitLabel,
  onSave,
  onCancel,
}: {
  category?: Category;
  submitLabel: string;
  onSave: (input: Partial<CategoryInput> & { name: string }) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [formError, setFormError] = useState<unknown>(null);
  const form = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: category?.name ?? '', slug: category?.slug ?? '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ name, slug }) => {
    setFormError(null);
    try {
      await onSave({ name, ...(slug && { slug }) });
    } catch (err) {
      if (!applyFieldErrors(err, form.setError, ['name', 'slug'])) setFormError(err);
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => void submit(e)}
      className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
    >
      <FormField label="Name" error={errors.name?.message}>
        <Input {...form.register('name')} />
      </FormField>
      <FormField label="Slug (optional)" error={errors.slug?.message}>
        <Input spellCheck={false} {...form.register('slug')} />
      </FormField>
      <div className="flex gap-2 sm:mt-6.5">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
          {submitLabel}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {formError !== null && (
        <p role="alert" className="text-sm text-destructive sm:col-span-3">
          {errorMessage(formError)}
        </p>
      )}
    </form>
  );
}
