import { Link } from 'react-router';

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-secondary">
      <div className="page-wrap grid gap-8 py-12 sm:grid-cols-3">
        <div>
          <p className="font-serif text-xl font-semibold">Hearth &amp; Co.</p>
          <p className="mt-2 max-w-xs text-sm text-muted-foreground">
            Well-made things for the home, sold by the people who make them.
          </p>
        </div>
        <nav aria-label="Shop" className="flex flex-col text-sm">
          <p className="font-medium">Shop</p>
          <Link className="inline-flex min-h-11 items-center hover:text-primary" to="/shop">
            Everything
          </Link>
          <Link
            className="inline-flex min-h-11 items-center hover:text-primary"
            to="/register?role=seller"
          >
            Sell with us
          </Link>
        </nav>
        <p className="text-sm text-muted-foreground sm:text-right">
          All prices are in Indian rupees (₹).
        </p>
      </div>
    </footer>
  );
}
