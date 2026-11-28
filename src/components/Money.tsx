import { formatEuro, isNegative, isPositive } from '@/lib/money';
import { cn } from '@/lib/utils';

interface MoneyProps {
  value: number;
  signed?: boolean;
  /** Show `–` instead of `€0`. */
  dashIfZero?: boolean;
  className?: string;
}

export default function Money({
  value,
  signed = false,
  dashIfZero = false,
  className,
}: MoneyProps) {
  if (dashIfZero && !isPositive(value) && !isNegative(value)) {
    return <span className={cn('text-muted-foreground', className)}>–</span>;
  }
  return (
    <span
      className={cn(
        signed && isPositive(value) && 'font-bold text-positive',
        signed && isNegative(value) && 'font-bold text-chip',
        className,
      )}
    >
      {formatEuro(value, { signed })}
    </span>
  );
}
