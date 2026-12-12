import { LayoutGrid, Menu, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router';

import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/hooks/use-cart';
import { useCategories } from '@/hooks/use-catalogue';
import { cn } from '@/lib/utils';

import { AccountMenu } from './account-menu';
import { BAR_BUTTON } from './bar';
import { HeaderSearch } from './header-search';
import { useAccountLinks } from './nav-links';
import { Wordmark } from './wordmark';

const sheetLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium transition-colors hover:bg-accent',
    isActive ? 'text-ink underline underline-offset-4' : 'text-ink-muted',
  );

function CartLink() {
  const { hasRole } = useAuth();
  const cart = useCart();
  if (!hasRole('customer')) return null;
  const count = cart.data?.itemCount ?? 0;
  return (
    <Button asChild variant="ghost" className={cn('relative px-3', BAR_BUTTON)}>
      {/* The label contains the visible text ("Cart 2"), as WCAG 2.5.3 asks. */}
      <Link to="/cart" aria-label={`Cart, ${String(count)} ${count === 1 ? 'item' : 'items'}`}>
        <ShoppingCart aria-hidden className="size-5" />
        <span className="hidden sm:inline">Cart</span>{' '}
        {count > 0 && (
          <span
            aria-hidden
            className="absolute top-0.5 left-6 grid min-w-5 place-items-center rounded-full bg-clay px-1 text-xs leading-5 font-semibold text-primary-foreground"
          >
            {count > 99 ? '99+' : count}
          </span>
        )}
      </Link>
    </Button>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const groups = useAccountLinks();
  const categories = useCategories();
  const close = () => {
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn('-ml-2 md:hidden', BAR_BUTTON)}
          aria-label="Open menu"
        >
          <Menu aria-hidden className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-full max-w-sm gap-0 overflow-y-auto">
        <SheetHeader className="border-b">
          <SheetTitle className="type-h3">
            {user ? `Hello, ${user.name.split(' ')[0] ?? user.name}` : 'Bazario'}
          </SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-4 py-6">
          {groups.map((group) => (
            <nav key={group.label} aria-label={group.label} className="flex flex-col">
              <p className="mb-1 type-eyebrow">{group.label}</p>
              {group.links.map((link) => (
                <NavLink key={link.to} to={link.to} end className={sheetLink} onClick={close}>
                  <link.icon aria-hidden className="mr-2 size-4" />
                  {link.label}
                </NavLink>
              ))}
            </nav>
          ))}
          <nav aria-label="Categories" className="flex flex-col">
            <p className="mb-1 type-eyebrow">Shop by category</p>
            <NavLink to="/shop" end className={sheetLink} onClick={close}>
              All products
            </NavLink>
            {categories.data?.data.map((c) => (
              <Link
                key={c.id}
                to={`/shop?categoryId=${c.id}`}
                className={sheetLink({ isActive: false })}
                onClick={close}
              >
                {c.name}
              </Link>
            ))}
          </nav>
          {user ? (
            <Button
              variant="outline"
              onClick={() => {
                close();
                void navigate('/');
                void logout();
              }}
            >
              Sign out
            </Button>
          ) : (
            <div className="grid gap-2">
              <Button asChild onClick={close}>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild variant="outline" onClick={close}>
                <Link to="/register">Create an account</Link>
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** White strip under the bar: every category, scrolling sideways when it runs out of room. */
function CategoryStrip() {
  const categories = useCategories();
  const [params] = useSearchParams();
  const active = params.get('categoryId');
  const item =
    'inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b px-3 text-sm whitespace-nowrap text-ink-muted transition-colors hover:text-ink';

  return (
    <nav aria-label="Categories" className="border-b">
      <ul className="page-wrap flex [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden">
        <li>
          <Link to="/shop" className={cn(item, 'border-transparent')}>
            <LayoutGrid aria-hidden className="size-4" />
            All products
          </Link>
        </li>
        {categories.isPending
          ? Array.from({ length: 8 }, (_, i) => (
              <li key={i} className="flex items-center px-3">
                <Skeleton className="h-4 w-20" />
              </li>
            ))
          : categories.data?.data.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/shop?categoryId=${c.id}`}
                  aria-current={active === c.id ? 'page' : undefined}
                  className={cn(
                    item,
                    active === c.id ? 'border-ink text-ink' : 'border-transparent',
                  )}
                >
                  {c.name}
                </Link>
              </li>
            ))}
      </ul>
    </nav>
  );
}

export function SiteHeader() {
  const { state } = useAuth();
  return (
    <header className="sticky top-0 z-10 bg-background/95 backdrop-blur">
      <div className="border-b">
        <div className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-2 md:h-16 md:flex-nowrap md:gap-x-6 md:py-0">
          <MobileMenu />
          <Wordmark />
          <HeaderSearch className="order-last w-full md:order-none md:max-w-2xl md:flex-1" />
          <div className="ml-auto flex items-center gap-1">
            {state.status === 'loading' ? (
              <Skeleton className="h-11 w-24" aria-label="Loading account" />
            ) : (
              <>
                <div className="hidden md:block">
                  <AccountMenu />
                </div>
                <CartLink />
              </>
            )}
          </div>
        </div>
      </div>
      <div className="hidden md:block">
        <CategoryStrip />
      </div>
    </header>
  );
}
