import type { Money } from '@/api/types';

/** The store's single display currency (decided 2026-12-12): Indian rupees. */
export const CURRENCY = 'INR';
export const LOCALE = 'en-IN';

const formatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Display only. Money stays a string everywhere else, and totals always come from the server
 * (`lineTotal`, `subtotal`, `totalAmount`): never add prices up in the browser.
 */
export function formatMoney(value: Money): string {
  return formatter.format(Number(value));
}

const dateFormatter = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' });
const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFormatter.format(new Date(iso));
