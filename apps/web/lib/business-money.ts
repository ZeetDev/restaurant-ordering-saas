// @ts-expect-error Native Node tests load TypeScript source directly.
import { businessCountries, businessCurrencies } from "../data/static/business-locales.ts";

/** Currency precision comes from the same committed options used by setup forms. */
export function currencyDigits(currency: string): number {
  const entry = businessCurrencies.find((option) => option.value === currency);
  if (!entry) throw new RangeError("Choose a supported currency.");
  return entry.digits;
}

/** Parse a decimal amount directly into integer minor units without floating-point rounding. */
export function parseBusinessPrice(
  value: string,
  currency: string,
  allowZero = false,
): number | null {
  const entry = businessCurrencies.find((option) => option.value === currency);
  if (!entry || !/^\d+(?:\.\d+)?$/.test(value)) return null;
  const [whole = "", fraction = ""] = value.split(".");
  if (fraction.length > entry.digits) return null;
  const scale = 10 ** entry.digits;
  const minor = Number(whole) * scale + Number(fraction.padEnd(entry.digits, "0"));
  return Number.isSafeInteger(minor) && minor >= (allowZero ? 0 : 1) && minor <= 100000 * scale
    ? minor
    : null;
}

/** Display an amount already expressed in major units, including its unambiguous ISO code. */
export function formatBusinessMoney(amount: number, currency: string): string {
  const digits = currencyDigits(currency);
  if (!Number.isFinite(amount)) throw new RangeError("Enter a valid amount.");
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export function validateBusinessLocale(country: string, currency: string): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!businessCountries.some((option) => option.value === country))
    errors.country = "Choose the country or territory where your business operates.";
  if (!businessCurrencies.some((option) => option.value === currency))
    errors.currency = "Choose the currency for your menu prices.";
  return errors;
}
