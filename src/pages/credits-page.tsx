import { useEffect } from 'react';

import { allPhotos } from '@/lib/photos';

/** Credits for every photograph on the site (each licence asks for attribution or allows it). */
export default function CreditsPage() {
  useEffect(() => {
    document.title = 'Photo credits · Bazario';
  }, []);

  return (
    <div className="page-wrap max-w-3xl py-16">
      <p className="type-eyebrow">Credits</p>
      <h1 className="mt-3 type-h1">Photographs</h1>
      <p className="mt-4 type-lead">
        The photographs set the mood for a department; they do not show products sold on Bazario.
        All come from Wikimedia Commons.
      </p>
      <ul role="list" className="mt-10 border-t">
        {allPhotos.map((p) => (
          <li key={p.id} className="border-b py-5">
            <p className="font-medium">{p.alt}</p>
            <p className="mt-1 text-sm text-ink-muted">
              {p.credit.by} ·{' '}
              <a className="underline underline-offset-4 hover:text-ink" href={p.credit.licenceUrl}>
                {p.credit.licence}
              </a>{' '}
              ·{' '}
              <a className="underline underline-offset-4 hover:text-ink" href={p.credit.page}>
                Source
              </a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
