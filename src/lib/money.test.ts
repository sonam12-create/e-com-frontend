import { describe, expect, it } from 'vitest';

import { formatMoney } from './money';

describe('formatMoney', () => {
  it('formats decimal strings as Indian rupees with en-IN grouping', () => {
    expect(formatMoney('1299.00')).toBe('₹1,299.00');
    expect(formatMoney('125000.5')).toBe('₹1,25,000.50');
    expect(formatMoney('0.00')).toBe('₹0.00');
  });
});
