import { NavLink, Outlet } from 'react-router';

import { useAuth } from '@/auth/auth-context';
import { cn } from '@/lib/utils';

const LINKS = [
  { to: '/account', label: 'Profile', end: true },
  { to: '/account/orders', label: 'Orders', end: false },
  { to: '/account/addresses', label: 'Addresses', end: true },
];

/** Account area: a quiet section nav (tabs on phones, a column from lg) beside the page. */
export default function AccountLayout() {
  const { user } = useAuth();
  return (
    <div className="page-wrap py-10 sm:py-14">
      <header className="flex flex-col gap-3 border-b pb-6">
        <p className="type-eyebrow">Your account</p>
        <p className="type-h2">{user?.name}</p>
      </header>
      <div className="mt-8 grid gap-8 lg:grid-cols-[12rem_1fr] lg:gap-16">
        <nav aria-label="Account" className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          <ul className="flex gap-1 lg:flex-col">
            {LINKS.map((l) => (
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
