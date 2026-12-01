'use client';

import { ChevronDown } from 'lucide-react';
import { useCurrency } from '@/components/payments/CurrencyProvider';

export default function CurrencySelector() {
  const { selectedCurrency, supportedCurrencies, setSelectedCurrency, isSaving } = useCurrency();
  const current = supportedCurrencies.find((currency) => currency.code === selectedCurrency);

  return (
    <label className="hidden md:flex items-center gap-2 border border-transparent hover:border-white p-2 rounded cursor-pointer text-sm text-white">
      <span className="font-bold text-white">{current?.symbol ?? '$'}</span>
      <div className="relative">
        <select
          value={selectedCurrency}
          onChange={(event) => setSelectedCurrency(event.target.value)}
          disabled={isSaving}
          className="appearance-none bg-transparent pr-5 text-sm font-bold text-white focus:outline-none cursor-pointer disabled:cursor-wait"
          aria-label="Select currency"
        >
          {supportedCurrencies.map((currency) => (
            <option key={currency.code} value={currency.code} className="text-black">
              {currency.code} — {currency.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 text-white" />
      </div>
    </label>
  );
}
