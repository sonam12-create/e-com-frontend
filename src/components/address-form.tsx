import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import type { Address, AddressInput } from '@/api/types';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ADDRESS_FIELDS,
  addressSchema,
  toAddressInput,
  toAddressValues,
  type AddressValues,
} from '@/lib/address-input';
import { applyFieldErrors, errorMessage } from '@/lib/errors';

/** Add / edit an address. `onSave` rejects with the ApiError; field errors land on fields. */
export function AddressForm({
  address,
  offerDefault = false,
  submitLabel,
  onSave,
  onCancel,
}: {
  address?: Address;
  /** Show "Make this my default address" (creating, when other addresses exist). */
  offerDefault?: boolean;
  submitLabel: string;
  onSave: (input: AddressInput) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const mode = address ? 'edit' : 'create';
  const [formError, setFormError] = useState<unknown>(null);
  const form = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: toAddressValues(address),
  });
  const { errors, isSubmitting } = form.formState;
  const isDefault = useWatch({ control: form.control, name: 'isDefault' });

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSave(toAddressInput(values, mode));
    } catch (err) {
      if (!applyFieldErrors(err, form.setError, ADDRESS_FIELDS)) setFormError(err);
    }
  });

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Full name" error={errors.recipientName?.message}>
          <Input autoComplete="name" {...form.register('recipientName')} />
        </FormField>
        <FormField label="Phone (optional)" error={errors.phone?.message}>
          <Input type="tel" autoComplete="tel" {...form.register('phone')} />
        </FormField>
      </div>
      <FormField label="Address" error={errors.line1?.message}>
        <Input autoComplete="address-line1" {...form.register('line1')} />
      </FormField>
      <FormField label="Flat, floor, landmark (optional)" error={errors.line2?.message}>
        <Input autoComplete="address-line2" {...form.register('line2')} />
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="City" error={errors.city?.message}>
          <Input autoComplete="address-level2" {...form.register('city')} />
        </FormField>
        <FormField label="State (optional)" error={errors.state?.message}>
          <Input autoComplete="address-level1" {...form.register('state')} />
        </FormField>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <FormField label="PIN code" error={errors.postalCode?.message}>
          <Input autoComplete="postal-code" {...form.register('postalCode')} />
        </FormField>
        <FormField label="Country" hint="2 letters, like IN" error={errors.countryCode?.message}>
          <Input
            autoComplete="country"
            maxLength={2}
            className="uppercase"
            {...form.register('countryCode')}
          />
        </FormField>
        <FormField label="Label (optional)" hint="Home, Work…" error={errors.label?.message}>
          <Input {...form.register('label')} />
        </FormField>
      </div>
      {offerDefault && (
        <div className="flex items-center gap-3">
          <Checkbox
            id="address-default"
            checked={isDefault}
            onCheckedChange={(c) => {
              form.setValue('isDefault', c === true);
            }}
          />
          <Label htmlFor="address-default">Make this my default address</Label>
        </div>
      )}
      {formError !== null && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(formError)}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
