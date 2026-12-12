import { Menu, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';

import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/hooks/use-cart';
import { cn } from '@/lib/utils';

import { AccountMenu } from './account-menu';
import { HeaderSearch } from './header-search';
import { useAccountLinks } from './nav-links';
import { Wordmark } from './wordmark';

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex min-h-11 items-center px-2 text-sm font-medium transition-colors hover:text-primary',
    isActive
      ? 'text-foreground underline decoration-primary decoration-2 underline-offset-8'
      : 'text-muted-foreground',
  );

function CartLink() {
  const { hasRole } = useAuth();
  const cart = useCart();
  if (!hasRole('customer')) return null;
  const count = cart.data?.itemCount ?? 0;
  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
        <ShoppingBag aria-hidden className="size-5" />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-0.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] leading-5 font-semibold text-primary-foreground"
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
  const close = () => {
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu aria-hidden className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-full max-w-sm overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-serif text-2xl">Hearth &amp; Co.</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-4 pb-8">
          <HeaderSearch onDone={close} />
          <nav aria-label="Shop" className="flex flex-col">
            <NavLink to="/shop" className={navClass} onClick={close}>
              Shop everything
            </NavLink>
          </nav>
          {groups.map((group) => (
            <nav key={group.label} aria-label={group.label} className="flex flex-col">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {group.label}
              </p>
              {group.links.map((link) => (
                <NavLink key={link.to} to={link.to} end className={navClass} onClick={close}>
                  <link.icon aria-hidden className="mr-2 size-4" />
                  {link.label}
                </NavLink>
              ))}
            </nav>
          ))}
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

export function SiteHeader() {
  const { state } = useAuth();
  return (
    <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="page-wrap flex h-16 items-center gap-3">
        <MobileMenu />
        <Wordmark />
        <nav aria-label="Main" className="ml-4 hidden md:flex">
          <NavLink to="/shop" className={navClass}>
            Shop
          </NavLink>
        </nav>
        <HeaderSearch className="ml-auto hidden w-full max-w-sm md:block" />
        <div className="ml-auto flex items-center gap-1 md:ml-2">
          {state.status === 'loading' ? (
            <Skeleton className="h-11 w-24" aria-label="Loading account" />
          ) : (
            <>
              <CartLink />
              <div className="hidden md:block">
                <AccountMenu />
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
