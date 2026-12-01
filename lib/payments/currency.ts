export const BASE_CURRENCY = 'USD' as const;

export const SUPPORTED_CURRENCIES = [
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: 'EUR' },
  { code: 'GBP', label: 'British Pound', symbol: 'GBP' },
  { code: 'CAD', label: 'Canadian Dollar', symbol: 'CAD' },
  { code: 'AUD', label: 'Australian Dollar', symbol: 'AUD' },
  { code: 'INR', label: 'Indian Rupee', symbol: 'INR' },
  { code: 'BDT', label: 'Bangladeshi Taka', symbol: 'BDT' },
] as const;

export type SupportedCurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]['code'];

export type CurrencyRateMap = Record<SupportedCurrencyCode, number>;

export interface CurrencyStatePayload {
  baseCurrency: SupportedCurrencyCode;
  selectedCurrency: SupportedCurrencyCode;
  supportedCurrencies: typeof SUPPORTED_CURRENCIES;
  rates: CurrencyRateMap;
  lastUpdated: string | null;
}

export const FALLBACK_RATES: CurrencyRateMap = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.35,
  AUD: 1.53,
  INR: 83.1,
  BDT: 109.5,
};

const SUPPORTED_SET = new Set<string>(SUPPORTED_CURRENCIES.map((currency) => currency.code));

export function sanitizeCurrency(input?: string | null): SupportedCurrencyCode {
  const normalized = input?.toUpperCase();
  if (normalized && SUPPORTED_SET.has(normalized)) {
    return normalized as SupportedCurrencyCode;
  }
  return BASE_CURRENCY;
}

export function normalizeRates(rates?: Partial<Record<string, number>> | null): CurrencyRateMap {
  const normalized = { ...FALLBACK_RATES };

  for (const currency of SUPPORTED_CURRENCIES) {
    const nextRate = rates?.[currency.code];
    if (typeof nextRate === 'number' && Number.isFinite(nextRate) && nextRate > 0) {
      normalized[currency.code] = nextRate;
    }
  }

  normalized.USD = 1;

  return normalized;
}

export function convertFromBaseCurrency(
  amount: number | null | undefined,
  currency: SupportedCurrencyCode,
  rates: CurrencyRateMap
) {
  const safeAmount = typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
  const rate = rates[currency] ?? 1;
  return Math.round(safeAmount * rate * 100) / 100;
}

export function formatCurrencyAmount(
  amount: number | null | undefined,
  currency: SupportedCurrencyCode,
  locale = 'en-US'
) {
  const safeAmount = typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function isRatesStale(lastUpdated?: string | null, maxAgeHours = 24) {
  if (!lastUpdated) {
    return true;
  }

  const ageMs = Date.now() - new Date(lastUpdated).getTime();
  return Number.isNaN(ageMs) || ageMs > maxAgeHours * 60 * 60 * 1000;
}

export function getPerInstallmentAmount(
  amount: number | null | undefined,
  installments: number,
  currency: SupportedCurrencyCode,
  rates: CurrencyRateMap
) {
  const converted = convertFromBaseCurrency(amount, currency, rates);
  return Math.round((converted / installments) * 100) / 100;
}
