'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CurrencyRateMap,
  CurrencyStatePayload,
  SupportedCurrencyCode,
  convertFromBaseCurrency,
  formatCurrencyAmount,
  getPerInstallmentAmount,
  sanitizeCurrency,
} from '@/lib/payments/currency';

interface CurrencyContextValue extends CurrencyStatePayload {
  isSaving: boolean;
  setSelectedCurrency: (currency: string) => Promise<void>;
  convertFromBase: (amount: number | null | undefined) => number;
  formatFromBase: (amount: number | null | undefined) => string;
  formatAmount: (amount: number | null | undefined, currency?: SupportedCurrencyCode) => string;
  perInstallmentAmount: (amount: number | null | undefined, installments: number) => number;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({
  initialState,
  children,
}: {
  initialState: CurrencyStatePayload;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [selectedCurrency, setSelectedCurrencyState] = useState<SupportedCurrencyCode>(initialState.selectedCurrency);
  const [rates, setRates] = useState<CurrencyRateMap>(initialState.rates);
  const [lastUpdated, setLastUpdated] = useState<string | null>(initialState.lastUpdated);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem('preferred_currency');
    if (stored) {
      setSelectedCurrencyState(sanitizeCurrency(stored));
    }
  }, []);

  async function setSelectedCurrency(currency: string) {
    const sanitized = sanitizeCurrency(currency);
    setIsSaving(true);
    setSelectedCurrencyState(sanitized);
    window.localStorage.setItem('preferred_currency', sanitized);

    try {
      const response = await fetch('/api/currencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currency: sanitized }),
      });

      if (response.ok) {
        const payload = await response.json();
        if (payload?.currencyState?.rates) {
          setRates(payload.currencyState.rates);
          setLastUpdated(payload.currencyState.lastUpdated ?? null);
        }
      }
    } finally {
      setIsSaving(false);
      router.refresh();
    }
  }

  const value: CurrencyContextValue = {
    ...initialState,
    selectedCurrency,
    rates,
    lastUpdated,
    isSaving,
    setSelectedCurrency,
    convertFromBase: (amount) => convertFromBaseCurrency(amount, selectedCurrency, rates),
    formatFromBase: (amount) =>
      formatCurrencyAmount(convertFromBaseCurrency(amount, selectedCurrency, rates), selectedCurrency),
    formatAmount: (amount, currency = selectedCurrency) => formatCurrencyAmount(amount, currency),
    perInstallmentAmount: (amount, installments) =>
      getPerInstallmentAmount(amount, installments, selectedCurrency, rates),
  };

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);

  if (!context) {
    throw new Error('useCurrency must be used inside CurrencyProvider');
  }

  return context;
}
