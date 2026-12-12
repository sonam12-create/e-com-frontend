import { Link } from 'react-router';

import { useAuth } from '@/auth/auth-context';
import { useCategories } from '@/hooks/use-catalogue';

import { Wordmark } from './wordmark';

const linkClass =
  'inline-flex min-h-11 items-center text-ink-muted transition-colors hover:text-ink sm:min-h-9';

export function SiteFooter() {
  const categories = useCategories();
  const top = categories.data?.data.slice(0, 6) ?? [];
  const { user, hasRole } = useAuth();
  const seller = hasRole('seller');

  return (
    <footer className="border-t">
      <div className="page-wrap grid grid-cols-2 gap-10 py-16 text-sm md:grid-cols-12">
        <div className="col-span-2 md:col-span-5">
          <Wordmark />
          <p className="mt-3 max-w-xs text-ink-muted">
            An online marketplace of independent sellers. One cart, priced in Indian rupees (₹).
          </p>
        </div>
        <nav aria-label="Popular categories" className="flex flex-col md:col-span-3">
          <p className="mb-2 type-eyebrow">Categories</p>
          {top.map((c) => (
            <Link key={c.id} className={linkClass} to={`/shop?categoryId=${c.id}`}>
              {c.name}
            </Link>
          ))}
          <Link className={linkClass} to="/shop">
            All products
          </Link>
        </nav>
        {/* Links follow the account: no "Sign in" for someone signed in, no orders for an admin. */}
        <nav aria-label="Your account" className="flex flex-col md:col-span-2">
          <p className="mb-2 type-eyebrow">Account</p>
          {user ? (
            <>
              <Link className={linkClass} to="/account">
                Your account
              </Link>
              {hasRole('customer') && (
                <>
                  <Link className={linkClass} to="/account/orders">
                    Your orders
                  </Link>
                  <Link className={linkClass} to="/cart">
                    Cart
                  </Link>
                </>
              )}
              {hasRole('admin') && (
                <Link className={linkClass} to="/admin/users">
                  Admin
                </Link>
              )}
            </>
          ) : (
            <>
              <Link className={linkClass} to="/login">
                Sign in
              </Link>
              <Link className={linkClass} to="/register">
                Create an account
              </Link>
            </>
          )}
        </nav>
        {(!user || seller) && (
          <nav aria-label="Sell" className="flex flex-col md:col-span-2">
            <p className="mb-2 type-eyebrow">Sell</p>
            {seller ? (
              <>
                <Link className={linkClass} to="/seller/products">
                  Your products
                </Link>
                <Link className={linkClass} to="/seller/orders">
                  Orders to fulfil
                </Link>
              </>
            ) : (
              <Link className={linkClass} to="/register?role=seller">
                Open a seller account
              </Link>
            )}
          </nav>
        )}
      </div>
      <div className="border-t">
        <div className="page-wrap flex flex-col gap-1 py-5 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Bazario</p>
          <Link
            className="inline-flex min-h-11 items-center transition-colors hover:text-ink sm:min-h-0"
            to="/credits"
          >
            Photographs from Wikimedia Commons, credited
          </Link>
        </div>
      </div>
    </footer>
  );
}
