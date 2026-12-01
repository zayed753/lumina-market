'use client';

import { useCurrency } from '@/components/payments/CurrencyProvider';

export default function Price({
  amount,
  className,
}: {
  amount: number | null | undefined;
  className?: string;
}) {
  const { formatFromBase } = useCurrency();

  return <span className={className}>{formatFromBase(amount)}</span>;
}
