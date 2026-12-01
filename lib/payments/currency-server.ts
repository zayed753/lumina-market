import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { isDemoMode } from '@/lib/demo/isDemoMode';
import {
  BASE_CURRENCY,
  CurrencyStatePayload,
  FALLBACK_RATES,
  SUPPORTED_CURRENCIES,
  SupportedCurrencyCode,
  normalizeRates,
  sanitizeCurrency,
  isRatesStale,
} from '@/lib/payments/currency';

async function fetchRemoteRates(): Promise<Partial<Record<SupportedCurrencyCode, number>> | null> {
  const configuredUrl = process.env.EXCHANGE_RATE_API_URL;
  const configuredKey = process.env.EXCHANGE_RATE_API_KEY;

  const candidates = [
    configuredUrl,
    configuredKey ? `https://v6.exchangerate-api.com/v6/${configuredKey}/latest/${BASE_CURRENCY}` : null,
    `https://open.er-api.com/v6/latest/${BASE_CURRENCY}`,
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 60 * 60 * 24 },
      });

      if (!response.ok) {
        continue;
      }

      const payload = await response.json();
      const rates = payload?.rates ?? payload?.conversion_rates;

      if (!rates || typeof rates !== 'object') {
        continue;
      }

      const normalized: Partial<Record<SupportedCurrencyCode, number>> = {};
      for (const currency of SUPPORTED_CURRENCIES) {
        const value = rates[currency.code];
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
          normalized[currency.code] = value;
        }
      }

      if (Object.keys(normalized).length > 0) {
        normalized.USD = 1;
        return normalized;
      }
    } catch (error) {
      console.warn('Exchange rate fetch failed:', error);
    }
  }

  return null;
}

export async function getCurrencyStatePayload(userId?: string | null): Promise<CurrencyStatePayload> {
  const cookieStore = await cookies();
  const cookieCurrency = sanitizeCurrency(cookieStore.get('preferred_currency')?.value);

  if (isDemoMode()) {
    return {
      baseCurrency: BASE_CURRENCY,
      selectedCurrency: cookieCurrency ?? BASE_CURRENCY,
      supportedCurrencies: SUPPORTED_CURRENCIES,
      rates: normalizeRates(FALLBACK_RATES),
      lastUpdated: null,
    };
  }

  const supabase = await createClient();

  let profileCurrency: SupportedCurrencyCode | null = null;
  if (userId) {
    const { data } = await supabase
      .from('profiles')
      .select('preferred_currency')
      .eq('id', userId)
      .single();

    profileCurrency = sanitizeCurrency((data as any)?.preferred_currency);
  }

  const { data: rateRows } = await supabase
    .from('exchange_rates')
    .select('quote_currency, rate, fetched_at')
    .eq('base_currency', BASE_CURRENCY);

  let lastUpdated: string | null = null;
  let dbRates: Partial<Record<string, number>> = {};

  if (rateRows && rateRows.length > 0) {
    for (const row of rateRows as any[]) {
      dbRates[row.quote_currency] = Number(row.rate);
      if (!lastUpdated || new Date(row.fetched_at).getTime() > new Date(lastUpdated).getTime()) {
        lastUpdated = row.fetched_at;
      }
    }
  }

  if (isRatesStale(lastUpdated)) {
    const remoteRates = await fetchRemoteRates();
    if (remoteRates) {
      const refreshedAt = new Date().toISOString();
      dbRates = { ...dbRates, ...remoteRates };
      lastUpdated = refreshedAt;

      const rows = Object.entries(remoteRates).map(([quote_currency, rate]) => ({
        base_currency: BASE_CURRENCY,
        quote_currency,
        rate,
        fetched_at: refreshedAt,
        source: 'remote',
      }));

      if (rows.length > 0) {
        await (supabase as any).from('exchange_rates').upsert(rows, {
          onConflict: 'base_currency,quote_currency',
        });
      }
    }
  }

  const rates = normalizeRates(Object.keys(dbRates).length > 0 ? dbRates : FALLBACK_RATES);

  return {
    baseCurrency: BASE_CURRENCY,
    selectedCurrency: profileCurrency ?? cookieCurrency ?? BASE_CURRENCY,
    supportedCurrencies: SUPPORTED_CURRENCIES,
    rates,
    lastUpdated,
  };
}
