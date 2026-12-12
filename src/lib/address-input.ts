import { z } from 'zod';

import type { Address, AddressInput } from '@/api/types';

const optional = (max: number, what: string) =>
  z
    .string()
    .trim()
    .max(max, { error: `Keep the ${what} under ${max} characters.` });

/** Mirrors the API's AddressInput rules (handoff 4, Addresses). */
export const addressSchema = z.object({
  label: optional(50, 'label'),
  recipientName: z
    .string()
    .trim()
    .min(1, { error: 'Write who receives the parcel.' })
    .max(100, { error: 'Keep the name under 100 characters.' }),
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[+\d\s()-]{6,20}$/.test(v), {
      error: 'Use 6 to 20 digits; + ( ) - and spaces are fine.',
    }),
  line1: z
    .string()
    .trim()
    .min(1, { error: 'Write the house number and street.' })
    .max(200, { error: 'Keep this line under 200 characters.' }),
  line2: optional(200, 'second line'),
  city: z
    .string()
    .trim()
    .min(1, { error: 'Write the town or city.' })
    .max(100, { error: 'Keep the city under 100 characters.' }),
  state: optional(100, 'state'),
  postalCode: z
    .string()
    .trim()
    .min(2, { error: 'Write the PIN or postal code.' })
    .max(20, { error: 'Keep the code under 20 characters.' }),
  countryCode: z
    .string()
    .trim()
    .regex(/^[a-zA-Z]{2}$/, { error: 'Use the 2-letter country code, like IN.' }),
  isDefault: z.boolean(),
});
export type AddressValues = z.infer<typeof addressSchema>;

export const ADDRESS_FIELDS = [
  'label',
  'recipientName',
  'phone',
  'line1',
  'line2',
  'city',
  'state',
  'postalCode',
  'countryCode',
] as const;

export const toAddressValues = (a?: Address): AddressValues => ({
  label: a?.label ?? '',
  recipientName: a?.recipientName ?? '',
  phone: a?.phone ?? '',
  line1: a?.line1 ?? '',
  line2: a?.line2 ?? '',
  city: a?.city ?? '',
  state: a?.state ?? '',
  postalCode: a?.postalCode ?? '',
  countryCode: a?.countryCode ?? 'IN',
  isDefault: false,
});

/**
 * Only documented fields. Creating omits empty optional fields; editing sends `null` so a field
 * the user cleared is cleared on the server too.
 */
export function toAddressInput(v: AddressValues, mode: 'create' | 'edit'): AddressInput {
  const opt = (s: string) => (s ? s : mode === 'edit' ? null : undefined);
  const input: AddressInput = {
    recipientName: v.recipientName,
    line1: v.line1,
    city: v.city,
    postalCode: v.postalCode,
    countryCode: v.countryCode.toUpperCase(),
  };
  const optionals = {
    label: opt(v.label),
    phone: opt(v.phone),
    line2: opt(v.line2),
    state: opt(v.state),
  };
  for (const [k, val] of Object.entries(optionals)) {
    if (val !== undefined) Object.assign(input, { [k]: val });
  }
  if (mode === 'create' && v.isDefault) input.isDefault = true;
  return input;
}
