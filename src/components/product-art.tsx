import type { Category } from '@/api/types';
import { categoryTint, initials } from '@/lib/category-art';
import { cn } from '@/lib/utils';

import { CategoryIcon } from './category-icon';

/**
 * Designed placeholder for products (the API has no images): the category's tint, the product's
 * initials and the category's icon. Never a stock photo posing as the product. Decorative: the
 * product's name is always printed next to it.
 */
export function ProductArt({
  name,
  category,
  size = 'md',
  className,
}: {
  name: string;
  category: Pick<Category, 'slug' | 'name'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        'relative isolate grid place-items-center overflow-hidden',
        categoryTint(category),
        className,
      )}
    >
      <span
        className={cn(
          'leading-none text-ink/70',
          size === 'sm' && 'font-display text-lg',
          size === 'md' && 'type-h1',
          size === 'lg' && 'type-display',
        )}
      >
        {initials(name)}
      </span>
      <CategoryIcon
        slug={category.slug}
        strokeWidth={1.75}
        className={cn(
          'absolute text-ink/40',
          size === 'sm' ? 'right-1 bottom-1 size-3' : 'right-3 bottom-3 size-5',
        )}
      />
    </div>
  );
}
