import type { ReactNode } from 'react';

import { Photo } from '@/components/photo';
import { photos } from '@/lib/photos';

/** Sign in / register: the form in a calm column, one photograph beside it on large screens. */
export function AuthLayout({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="page-wrap grid gap-12 py-12 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-16">
      <div className="w-full max-w-md lg:col-span-5">
        <p className="type-eyebrow">Bazario account</p>
        <h1 className="mt-3 type-h1">{title}</h1>
        <div className="mt-4 text-ink-muted">{intro}</div>
        <div className="mt-10">{children}</div>
      </div>
      <figure className="hidden lg:col-span-6 lg:col-start-7 lg:block">
        <div className="aspect-[4/5] overflow-hidden rounded-sm bg-paper-sunk">
          <Photo photo={photos.clothing} sizes="45vw" className="object-[60%_50%]" />
        </div>
      </figure>
    </div>
  );
}
