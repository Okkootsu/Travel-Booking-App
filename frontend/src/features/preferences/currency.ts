import { Money } from "@/types";

export type SupportedLocale = "en" | "tr";
export type SupportedCurrency = "USD" | "EUR" | "GBP" | "TRY";

export const SUPPORTED_CURRENCIES: {
  code: SupportedCurrency;
  symbol: string;
  labelEn: string;
  labelTr: string;
}[] = [
  { code: "USD", symbol: "$", labelEn: "US Dollar", labelTr: "ABD Doları" },
  { code: "EUR", symbol: "€", labelEn: "Euro", labelTr: "Euro" },
  { code: "GBP", symbol: "£", labelEn: "British Pound", labelTr: "İngiliz Sterlini" },
  { code: "TRY", symbol: "₺", labelEn: "Turkish Lira", labelTr: "Türk Lirası" },
];

// Deterministic portfolio demo exchange rates (1 USD = X)
const RATES_FROM_USD: Record<SupportedCurrency, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  TRY: 35.5,
};

export function isSupportedCurrency(value?: string | null): value is SupportedCurrency {
  if (!value) return false;
  const upper = value.toUpperCase();
  return upper === "USD" || upper === "EUR" || upper === "GBP" || upper === "TRY";
}

export function isSupportedLocale(value?: string | null): value is SupportedLocale {
  return value === "en" || value === "tr";
}

export function convertFromUsd(
  amountUsd: number,
  targetCurrency: SupportedCurrency,
): number {
  const rate = RATES_FROM_USD[targetCurrency] ?? 1;
  return Math.round(amountUsd * rate * 100) / 100;
}

export function convertToUsd(
  amount: number,
  fromCurrency: SupportedCurrency,
): number {
  const rate = RATES_FROM_USD[fromCurrency] ?? 1;
  return Math.round((amount / rate) * 100) / 100;
}

export function convertMoney(
  money: Money,
  targetCurrency: SupportedCurrency,
): Money {
  const fromUpper = (money.currency || "USD").toUpperCase();
  if (fromUpper === targetCurrency) {
    return money;
  }

  const fromRate = isSupportedCurrency(fromUpper)
    ? RATES_FROM_USD[fromUpper]
    : 1;
  const toRate = RATES_FROM_USD[targetCurrency];

  const amountInUsd = money.amount / fromRate;
  const converted = Math.round(amountInUsd * toRate * 100) / 100;

  return {
    amount: converted,
    currency: targetCurrency,
  };
}

export function formatCurrencyAmount(
  amount: number,
  currency: string,
  locale: SupportedLocale,
): string {
  try {
    return new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export function formatConvertedMoney(
  money: Money,
  targetCurrency: SupportedCurrency,
  locale: SupportedLocale,
): string {
  const converted = convertMoney(money, targetCurrency);
  return formatCurrencyAmount(converted.amount, converted.currency, locale);
}
