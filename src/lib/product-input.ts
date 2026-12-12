import { z } from 'zod';

import type { Product, ProductInput } from '@/api/types';

/** Mirrors the API (handoff 4, Products): price up to 2 decimals, stock 0..1 000 000. */
export const productSchema = z.object({
  categoryId: z.string().min(1, { error: 'Choose a category.' }),
  name: z
    .string()
    .trim()
    .min(1, { error: 'Give the product a name.' })
    .max(200, { error: 'Keep the name under 200 characters.' }),
  description: z
    .string()
    .trim()
    .max(5000, { error: 'Keep the description under 5000 characters.' }),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,10}(\.\d{1,2})?$/, { error: 'Write a price in rupees, like 499 or 499.50.' }),
  stock: z
    .string()
    .trim()
    .regex(/^\d+$/, { error: 'Write a whole number, 0 or more.' })
    .refine((v) => Number(v) <= 1_000_000, { error: 'At most 1,000,000.' }),
  isActive: z.boolean(),
});
export type ProductValues = z.infer<typeof productSchema>;

export const PRODUCT_FIELDS = [
  'categoryId',
  'name',
  'description',
  'price',
  'stock',
  'isActive',
] as const;

export const toProductValues = (p?: Product): ProductValues => ({
  categoryId: p?.category.id ?? '',
  name: p?.name ?? '',
  description: p?.description ?? '',
  price: p?.price ?? '',
  stock: p ? String(p.stock) : '',
  isActive: p?.isActive ?? true,
});

/** The full create body. Price stays a string (the API accepts "499.50"). */
export function toProductInput(v: ProductValues): ProductInput {
  return {
    categoryId: v.categoryId,
    name: v.name,
    ...(v.description && { description: v.description }),
    price: v.price,
    stock: Number(v.stock),
    isActive: v.isActive,
  };
}

/** Only the fields the seller changed (an empty PATCH is rejected by the API). */
export function changedProductInput(
  v: ProductValues,
  dirty: Partial<Record<keyof ProductValues, boolean | undefined>>,
): Partial<ProductInput> {
  const out: Partial<ProductInput> = {};
  if (dirty.categoryId) out.categoryId = v.categoryId;
  if (dirty.name) out.name = v.name;
  if (dirty.description) out.description = v.description;
  if (dirty.price) out.price = v.price;
  if (dirty.stock) out.stock = Number(v.stock);
  if (dirty.isActive) out.isActive = v.isActive;
  return out;
}
