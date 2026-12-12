import { Minus, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** − value + control. `label` names what is counted, for screen readers. */
export function QuantityStepper({
  value,
  min = 1,
  max,
  disabled = false,
  label,
  onChange,
  className,
}: {
  value: number;
  min?: number;
  max: number;
  disabled?: boolean;
  label: string;
  onChange: (next: number) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex h-11 w-fit items-center rounded-md border border-input',
        className,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="One fewer"
        disabled={disabled || value <= min}
        onClick={() => {
          onChange(value - 1);
        }}
      >
        <Minus aria-hidden />
      </Button>
      <output aria-live="polite" className="w-8 text-center text-sm font-medium tabular-nums">
        {value}
      </output>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="One more"
        disabled={disabled || value >= max}
        onClick={() => {
          onChange(value + 1);
        }}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  );
}
