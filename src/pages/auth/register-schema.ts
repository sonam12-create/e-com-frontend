import { z } from 'zod';

const bytes = (s: string) => new TextEncoder().encode(s).length;

/** Mirrors the API: password 8 to 72 bytes (bcrypt), role only customer or seller. */
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Write the name to show on your orders.' })
    .max(100, { error: 'Keep the name under 100 characters.' }),
  email: z.email({ error: 'Write an email address, like you@example.com.' }),
  password: z
    .string()
    .refine((p) => bytes(p) >= 8, { error: 'Use at least 8 characters.' })
    .refine((p) => bytes(p) <= 72, { error: 'Use at most 72 characters (fewer with emoji).' }),
  role: z.enum(['customer', 'seller']),
});
