import { Decimal } from "decimal.js";
import {
  getCurrencyFlag,
  getCurrencyMetadata,
} from "./currencyMetadata";

Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_UP, toExpNeg: -7, toExpPos: 21 });

export interface CurrencyOption {
  code: string;
  name: string;
  symbol?: string;
  type?: string;
}

export interface CurrencyRatesCache {
  base: string;
  rates: Record<string, number>;
  currencies: CurrencyOption[];
  ratesDate: string;
  ratesDateByCode?: Record<string, string>;
  fetchedAt: number;
  provider?: "Frankfurter";
}

export interface CurrencyPair {
  from: string;
  to: string;
}

export interface CurrencyHistoryEntry extends CurrencyPair {
  id: string;
  amount: string;
  result: string;
  rate: string;
  rateDate: string;
  rateStatus: "updated" | "cached" | "offline" | "historical";
  createdAt: number;
}

export interface CurrencyPreferences {
  favoriteCodes: string[];
  favoritePairs: CurrencyPair[];
  recentCodes: string[];
  history: CurrencyHistoryEntry[];
}

export const CURRENCY_RATES_CACHE_KEY = "@calcpro/currency_rates_v2";
export const CURRENCY_PREFERENCES_KEY = "@calcpro/currency_preferences_v1";
export const CURRENCY_RATE_PROVIDER = "Frankfurter";
export const DEFAULT_CURRENCY_PREFERENCES: CurrencyPreferences = {
  favoriteCodes: [],
  favoritePairs: [],
  recentCodes: [],
  history: [],
};

export function currencyFlag(code: string): string | undefined {
  return getCurrencyFlag(code);
}

export function currencySearchText(currency: CurrencyOption): string {
  const meta = getCurrencyMetadata(currency.code);
  return `${currency.code} ${currency.name} ${currency.symbol ?? meta?.symbol ?? ""} ${meta?.territory ?? ""} ${meta?.searchTerms ?? ""}`.toLowerCase();
}

export function parseCurrencyAmount(raw: string): Decimal {
  const value = raw.trim();
  const westernGrouped = /^\d{1,3}(?:,\d{3})+(?:\.\d*)?$/;
  const indianGrouped = /^\d{1,2}(?:,\d{2})*,\d{3}(?:\.\d*)?$/;
  const plain = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
  if (!(plain.test(value) || westernGrouped.test(value) || indianGrouped.test(value))) {
    throw new Error(value ? "Enter a valid amount." : "Enter an amount to convert.");
  }
  const amount = new Decimal(value.replace(/,/g, ""));
  if (!amount.isFinite() || amount.isNegative()) throw new Error("Enter a non-negative finite amount.");
  return amount;
}

export function convertCurrencyDecimal(
  amount: Decimal.Value,
  from: string,
  to: string,
  rates: Record<string, number>,
): Decimal {
  let decimalAmount: Decimal;
  try {
    decimalAmount = new Decimal(amount);
  } catch {
    throw new Error("Enter a valid amount.");
  }
  if (!decimalAmount.isFinite() || decimalAmount.isNegative()) {
    throw new Error("Enter a non-negative finite amount.");
  }
  if (from === to) return decimalAmount;
  const fromRate = rates[from];
  const toRate = rates[to];
  if (!Number.isFinite(fromRate) || !Number.isFinite(toRate) || fromRate <= 0 || toRate <= 0) {
    throw new Error("Rate unavailable for this currency pair.");
  }
  return decimalAmount.times(new Decimal(toRate)).dividedBy(new Decimal(fromRate));
}

export function convertCurrency(amount: number, from: string, to: string, rates: Record<string, number>): number {
  const result = convertCurrencyDecimal(amount, from, to, rates).toNumber();
  if (!Number.isFinite(result)) throw new Error("Result is outside the supported numeric range.");
  return result;
}

export function currencyFractionDigits(code: string): number {
  const meta = getCurrencyMetadata(code);
  if (meta) return meta.decimals;
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

function groupIndianDigits(value: string): string {
  if (value.length <= 3) return value;
  const lastThree = value.slice(-3);
  const leading = value.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${leading},${lastThree}`;
}

function groupWesternDigits(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatCurrencyAmount(value: Decimal.Value, currency: CurrencyOption): string {
  const amount = new Decimal(value);
  const meta = getCurrencyMetadata(currency.code);
  const places = currencyFractionDigits(currency.code);
  const fixed = amount.toDecimalPlaces(places, Decimal.ROUND_HALF_UP).toFixed(places);
  const [integerPart, decimalPart] = fixed.split(".");
  const sign = integerPart.startsWith("-") ? "-" : "";
  const digits = sign ? integerPart.slice(1) : integerPart;
  const grouped = meta?.grouping === "indian" ? groupIndianDigits(digits) : groupWesternDigits(digits);
  const symbol = currency.symbol?.trim() || meta?.symbol || currency.code;
  return `${sign}${symbol} ${grouped}${decimalPart === undefined ? "" : `.${decimalPart}`}`;
}

export function formatCurrencyRate(value: Decimal): string {
  return value.toSignificantDigits(8, Decimal.ROUND_HALF_UP).toString();
}

export function currencyRateDate(cache: CurrencyRatesCache, from: string, to: string): string {
  if (from === to) return cache.ratesDateByCode?.[from] ?? cache.ratesDate;
  const dates = [from, to]
    .filter((code) => code !== cache.base)
    .map((code) => cache.ratesDateByCode?.[code] ?? cache.ratesDate);
  const uniqueDates = [...new Set(dates)];
  return uniqueDates.length > 0 ? uniqueDates.join(" / ") : cache.ratesDate;
}

export function validateCurrencyRatesCache(value: unknown): value is CurrencyRatesCache {
  if (!value || typeof value !== "object") return false;
  const cache = value as Partial<CurrencyRatesCache>;
  if (cache.base !== "USD" || !cache.rates || typeof cache.rates !== "object" || !Array.isArray(cache.currencies)) return false;
  if (!Number.isFinite(cache.fetchedAt) || typeof cache.ratesDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(cache.ratesDate)) return false;
  if (Object.keys(cache.rates).length === 0 || !cache.currencies.some((currency) => currency?.code === "USD")) return false;
  return Object.entries(cache.rates).every(([code, rate]) => /^[A-Z]{3}$/.test(code) && Number.isFinite(rate) && rate > 0);
}

export function parseCurrencyRateRows(
  rateRows: unknown,
  currencyRows: unknown,
  base = "USD",
  fetchedAt = Date.now(),
): CurrencyRatesCache {
  if (!Array.isArray(rateRows) || !Array.isArray(currencyRows) || rateRows.length === 0) {
    throw new Error("The exchange-rate service returned invalid data.");
  }
  const rates: Record<string, number> = { [base]: 1 };
  const ratesDateByCode: Record<string, string> = {};
  const validDates: string[] = [];
  for (const rawRow of rateRows) {
    if (!rawRow || typeof rawRow !== "object") continue;
    const row = rawRow as { base?: unknown; quote?: unknown; currency?: unknown; rate?: unknown; date?: unknown };
    const code = typeof row.quote === "string" ? row.quote : typeof row.currency === "string" ? row.currency : "";
    if (row.base !== base || !/^[A-Z]{3}$/.test(code) || typeof row.rate !== "number" || !Number.isFinite(row.rate) || row.rate <= 0) continue;
    if (typeof row.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) continue;
    rates[code] = row.rate;
    ratesDateByCode[code] = row.date;
    validDates.push(row.date);
  }
  const currencies: CurrencyOption[] = currencyRows.flatMap((rawCurrency) => {
    if (!rawCurrency || typeof rawCurrency !== "object") return [];
    const item = rawCurrency as { iso_code?: unknown; currency?: unknown; name?: unknown; symbol?: unknown; type?: unknown };
    const code = typeof item.iso_code === "string" ? item.iso_code : typeof item.currency === "string" ? item.currency : "";
    if (!/^[A-Z]{3}$/.test(code) || !rates[code] || typeof item.name !== "string" || !item.name.trim()) return [];
    if (typeof item.type === "string" && item.type !== "currency") return [];
    return [{ code, name: item.name.trim(), symbol: typeof item.symbol === "string" ? item.symbol : undefined, type: typeof item.type === "string" ? item.type : "currency" }];
  });
  if (!currencies.some((currency) => currency.code === base)) currencies.unshift({ code: base, name: "United States Dollar", symbol: "$", type: "currency" });
  if (Object.keys(rates).length < 2 || currencies.length < 2 || validDates.length === 0) {
    throw new Error("The exchange-rate service returned no usable currency rates.");
  }
  const cache: CurrencyRatesCache = {
    base,
    rates,
    currencies,
    ratesDate: validDates.sort().at(-1)!,
    ratesDateByCode,
    fetchedAt,
    provider: CURRENCY_RATE_PROVIDER,
  };
  if (!validateCurrencyRatesCache(cache)) throw new Error("The exchange-rate service returned invalid data.");
  return cache;
}

export async function fetchCurrencyRates(date?: string): Promise<CurrencyRatesCache> {
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Choose a date in YYYY-MM-DD format.");
  const dateQuery = date ? `&date=${encodeURIComponent(date)}` : "";
  const [ratesResponse, currenciesResponse] = await Promise.all([
    fetch(`https://api.frankfurter.dev/v2/rates?base=USD${dateQuery}`),
    fetch("https://api.frankfurter.dev/v2/currencies"),
  ]);
  if (!ratesResponse.ok || !currenciesResponse.ok) throw new Error("Exchange rates are unavailable right now.");
  const [rateRows, currencyRows] = await Promise.all([ratesResponse.json(), currenciesResponse.json()]);
  return parseCurrencyRateRows(rateRows, currencyRows);
}
