import { describe, expect, it } from 'vitest';

import { categoryTint, initials } from './category-art';

describe('placeholder art', () => {
  it('uses two initials for several words and two letters for one', () => {
    expect(initials('The Pragmatic Programmer')).toBe('TP');
    expect(initials('USB-C Charger 65W')).toBe('UC');
    expect(initials('Headphones')).toBe('He');
    expect(initials('  ')).toBe('');
  });

  it('gives a category the same tint every time', () => {
    expect(categoryTint({ slug: 'books' })).toBe(categoryTint({ slug: 'books' }));
    expect(categoryTint({ slug: 'books' })).toMatch(/^bg-tint-[1-6]$/);
  });
});
