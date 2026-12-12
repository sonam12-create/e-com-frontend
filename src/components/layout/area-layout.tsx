import { NavLink, Outlet } from 'react-router';

import { cn } from '@/lib/utils';

export interface AreaLink {
  to: string;
  label: string;
  /** Match only this exact path (not its children). */
  end?: boolean;
}

/**
 * Account / selling / admin areas: eyebrow + title, a quiet section nav (tabs on phones, a column
 * from lg) and the page beside it.
 */
export function AreaLayout({
  eyebrow,
  title,
  label,
  links,
}: {
  eyebrow: string;
  title: string;
  label: string;
  links: AreaLink[];
}) {
  return (
    <div className="page-wrap py-10 sm:py-14">
      <header className="flex flex-col gap-3 border-b pb-6">
        <p className="type-eyebrow">{eyebrow}</p>
        <p className="type-h2">{title}</p>
      </header>
      <div className="mt-8 grid gap-8 lg:grid-cols-[12rem_1fr] lg:gap-16">
        <nav aria-label={label} className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          <ul className="flex gap-1 lg:flex-col">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-11 items-center rounded-sm px-3 text-sm whitespace-nowrap transition-colors',
                      isActive
                        ? 'bg-paper-sunk font-medium text-ink'
                        : 'text-ink-muted hover:text-ink',
                    )
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
