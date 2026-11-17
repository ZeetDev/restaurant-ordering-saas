/** Rupee amounts retain paise in labels, confirmations and accessible text. */
export function roundMoney(value: number) {
  return Math.sign(value) * (Math.round((Math.abs(value) + Number.EPSILON) * 100) / 100);
}

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(
  value: number,
  { currency = "INR", locale = "en-IN" }: { currency?: string; locale?: string } = {},
) {
  const formatter =
    currency === "INR" && locale === "en-IN"
      ? rupees
      : new Intl.NumberFormat(locale, {
          style: "currency",
          currency,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  return formatter.format(roundMoney(value));
}

/** Cash inputs accept paise, never silently round additional entered precision. */
export function parseCashAmount(value: string): number | null {
  const input = value.trim();
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(input)) return null;
  const amount = Number(input);
  return Number.isFinite(amount) && Number.isSafeInteger(Math.round(amount * 100)) ? amount : null;
}
