import { useMatches } from 'react-router';

/** Phase-0 stand-in for screens built in later phases. Removed once every route has its page. */
export default function PlaceholderPage() {
  const matches = useMatches();
  const handle = matches.at(-1)?.handle as { title?: string; phase?: number } | undefined;
  return (
    <section className="page-wrap py-16">
      <h1 className="text-4xl">{handle?.title ?? 'Coming soon'}</h1>
      <p className="mt-3 text-muted-foreground">Built in phase {handle?.phase ?? '?'}.</p>
    </section>
  );
}
