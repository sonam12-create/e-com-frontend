import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { useSellerProductMutations } from '@/hooks/use-seller-products';

import { ProductForm } from './product-form';

export default function NewProductPage() {
  const { create } = useSellerProductMutations();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Add a product · Bazario';
  }, []);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="type-h3">Add a product</h1>
        <p className="mt-2 text-sm text-ink-muted">
          There are no product photos yet: shoppers see a designed tile with its initials.
        </p>
      </div>
      <ProductForm
        submitLabel="Add product"
        onCreate={async (input) => {
          const product = await create.mutateAsync(input);
          toast.success(`${product.name} is added`);
          void navigate('/seller/products');
        }}
      />
    </div>
  );
}
