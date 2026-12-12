import type { Category } from '@/api/types';

/** Placeholder art helpers: a stable tint per category slug and the product's initials. */
const TINTS = [
  'bg-tint-1',
  'bg-tint-2',
  'bg-tint-3',
  'bg-tint-4',
  'bg-tint-5',
  'bg-tint-6',
] as const;

function hash(value: string) {
  let h = 0;
  for (const ch of value) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export function categoryTint(category: Pick<Category, 'slug'>) {
  return TINTS[hash(category.slug) % TINTS.length] ?? 'bg-tint-1';
}

/** "The Pragmatic Programmer" → "TP"; "Headphones" → "He". */
export function initials(name: string) {
  const words = name.split(/[\s-]+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  const [first = '', second] = words;
  if (second) return (first.charAt(0) + second.charAt(0)).toUpperCase();
  return first.charAt(0).toUpperCase() + first.charAt(1).toLowerCase();
}
