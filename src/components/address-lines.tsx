import type { ShippingAddress } from '@/api/types';

/** An address as the lines a courier reads. Works for saved addresses and order snapshots. */
export function AddressLines({ address }: { address: ShippingAddress }) {
  const place = [address.city, address.state, address.postalCode].filter(Boolean).join(', ');
  return (
    <address className="text-sm leading-relaxed text-ink-muted not-italic">
      <span className="block font-medium text-ink">{address.recipientName}</span>
      <span className="block">{address.line1}</span>
      {address.line2 && <span className="block">{address.line2}</span>}
      <span className="block">{place}</span>
      <span className="block">{address.countryCode}</span>
      {address.phone && <span className="block">{address.phone}</span>}
    </address>
  );
}
