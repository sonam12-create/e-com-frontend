import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { useAuth } from '@/auth/auth-context';
import { Skeleton } from '@/components/ui/skeleton';
import { useProduct } from '@/hooks/use-catalogue';
import { useSellerProductMutations } from '@/hooks/use-seller-products';
import { errorMessage, isApiError } from '@/lib/errors';

import { ProductForm } from './product-form';

/** Loads with the token so a switched-off product (visible to its seller) can be edited. */
export default function EditProductPage() {
  const { id = '' } = useParams();
  const { user, hasRole } = useAuth();
  const product = useProduct(id, { withAuth: true });
  const { update } = useSellerProductMutations();

  useEffect(() => {
    document.title = 'Edit product · Bazario';
  }, []);

  const back = (
    <Link
      to="/seller/products"
      className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-4" />
      My products
    </Link>
  );

  if (product.isPending) {
    return (
      <div className="grid gap-6">
        {back}
        <Skeleton className="h-96 max-w-2xl" />
      </div>
    );
  }
  if (product.isError) {
    return (
      <div role="alert" className="grid gap-3">
        {back}
        <h1 className="type-h3">
          {isApiError(product.error, 404) ? 'Product not found' : "This product didn't load"}
        </h1>
        <p className="text-sm text-ink-muted">{errorMessage(product.error)}</p>
      </div>
    );
  }

  const p = product.data;
  const yours = p.sellerId === user?.id || hasRole('admin');

  return (
    <div className="grid gap-8">
      <div>
        {back}
        <h1 className="mt-2 type-h3">Edit {p.name}</h1>
      </div>
      {yours ? (
        <ProductForm
          key={p.id}
          product={p}
          submitLabel="Save changes"
          onUpdate={async (input) => {
            await update.mutateAsync({ id: p.id, input });
            toast.success('Changes saved');
          }}
        />
      ) : (
        <p role="alert" className="text-sm text-ink-muted">
          This product belongs to another seller, so you can't edit it.
        </p>
      )}
    </div>
  );
}
