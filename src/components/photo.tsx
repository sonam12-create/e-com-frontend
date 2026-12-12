import type { Photo as PhotoData } from '@/lib/photos';
import { cn } from '@/lib/utils';

/** A licensed photograph with responsive sources. `sizes` says how wide it renders. */
export function Photo({
  photo,
  sizes,
  priority = false,
  className,
}: {
  photo: PhotoData;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      className={cn('block h-full w-full object-cover', className)}
    />
  );
}
