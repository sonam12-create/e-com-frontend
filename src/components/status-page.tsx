import type { ReactNode } from 'react';

/** Shared layout for 404 / 403 / error screens. */
export function StatusPage({
  eyebrow,
  title,
  children,
  actions,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <section className="page-wrap grid min-h-[60vh] place-content-center py-16 text-center">
      <p className="text-sm font-medium tracking-wide text-brass uppercase">{eyebrow}</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">{title}</h1>
      <div className="mx-auto mt-4 max-w-prose text-muted-foreground">{children}</div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>
    </section>
  );
}
