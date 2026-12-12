import { cn } from '@/lib/utils';

/** Eyebrow + serif heading used to open every editorial section. */
export function SectionHead({
  id,
  eyebrow,
  title,
  subtitle,
  className,
}: {
  id: string;
  eyebrow?: string | undefined;
  title: string;
  subtitle?: string | undefined;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {eyebrow && <p className="type-eyebrow">{eyebrow}</p>}
      <h2 id={id} className="type-h2">
        {title}
      </h2>
      {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
    </div>
  );
}
