import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';

import type { Product, ProductInput } from '@/api/types';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCategories } from '@/hooks/use-catalogue';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import {
  changedProductInput,
  PRODUCT_FIELDS,
  productSchema,
  toProductInput,
  toProductValues,
  type ProductValues,
} from '@/lib/product-input';

/**
 * Create / edit a product. Creating sends the whole body; editing sends only changed fields.
 * Server field errors (e.g. unknown category → `categoryId`) land under their fields.
 */
export function ProductForm({
  product,
  submitLabel,
  onCreate,
  onUpdate,
}: {
  product?: Product;
  submitLabel: string;
  onCreate?: (input: ProductInput) => Promise<unknown>;
  onUpdate?: (input: Partial<ProductInput>) => Promise<unknown>;
}) {
  const categories = useCategories();
  const [formError, setFormError] = useState<unknown>(null);
  const form = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: toProductValues(product),
  });
  const { errors, isSubmitting, isDirty, dirtyFields } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (product && onUpdate) {
        await onUpdate(changedProductInput(values, dirtyFields));
        form.reset(values);
      } else if (onCreate) {
        await onCreate(toProductInput(values));
      }
    } catch (err) {
      if (!applyFieldErrors(err, form.setError, PRODUCT_FIELDS)) setFormError(err);
    }
  });

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid max-w-2xl gap-6">
      <FormField label="Name" error={errors.name?.message}>
        <Input {...form.register('name')} />
      </FormField>

      <Controller
        control={form.control}
        name="categoryId"
        render={({ field }) => (
          <div className="grid gap-1.5">
            <Label htmlFor="product-category">Category</Label>
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger
                id="product-category"
                className="w-full sm:w-80"
                onBlur={field.onBlur}
                aria-invalid={errors.categoryId ? true : undefined}
                aria-describedby={errors.categoryId ? 'product-category-error' : undefined}
              >
                <SelectValue placeholder={categories.isPending ? 'Loading…' : 'Choose one'} />
              </SelectTrigger>
              <SelectContent>
                {categories.data?.data.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.categoryId?.message && (
              <p id="product-category-error" className="text-sm font-medium text-destructive">
                {errors.categoryId.message}
              </p>
            )}
          </div>
        )}
      />

      <FormField
        label="Description (optional)"
        hint="What it is, what it's made of, sizes. Plain text."
        error={errors.description?.message}
      >
        <Textarea rows={5} {...form.register('description')} />
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Price (₹)" hint="Up to 2 decimals" error={errors.price?.message}>
          <Input inputMode="decimal" autoComplete="off" {...form.register('price')} />
        </FormField>
        <FormField label="Stock" hint="How many you can send" error={errors.stock?.message}>
          <Input inputMode="numeric" autoComplete="off" {...form.register('stock')} />
        </FormField>
      </div>

      <Controller
        control={form.control}
        name="isActive"
        render={({ field }) => (
          <div className="flex items-start gap-3">
            <Checkbox
              id="product-active"
              checked={field.value}
              onCheckedChange={(c) => {
                field.onChange(c === true);
              }}
              className="mt-0.5"
            />
            <div>
              <Label htmlFor="product-active">On sale</Label>
              <p className="mt-1 text-sm text-ink-muted">
                Switched-off products are hidden from shoppers and can't be bought.
              </p>
            </div>
          </div>
        )}
      />

      {formError !== null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(formError)}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t pt-6">
        <Button type="submit" disabled={isSubmitting || (product !== undefined && !isDirty)}>
          {isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
          {submitLabel}
        </Button>
        <Button asChild variant="ghost">
          <Link to="/seller/products">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
