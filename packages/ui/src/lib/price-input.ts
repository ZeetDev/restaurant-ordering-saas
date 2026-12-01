import { evaluatePriceExpression } from "./price-expression";

export const priceScaleAliases = [
  { power: 2, label: "Hundred", aliases: ["hundred", "hundreds"] },
  { power: 3, label: "Thousand", aliases: ["k", "th", "thou", "thsd", "thousand", "thousands"] },
  { power: 5, label: "Lakh", aliases: ["l", "lk", "lac", "lacs", "lakh", "lakhs"] },
  { power: 6, label: "Million", aliases: ["m", "mn", "mm", "million", "millions"] },
  { power: 7, label: "Crore", aliases: ["cr", "crore", "crores"] },
  { power: 9, label: "Billion", aliases: ["b", "bn", "bln", "bill", "billion", "billions"] },
  { power: 12, label: "Trillion", aliases: ["t", "tn", "trn", "trillion", "trillions"] },
  { power: 15, label: "Quadrillion", aliases: ["qn", "quadrillion", "quadrillions"] },
] as const;

const suffixPowers = new Map<string, number>(
  priceScaleAliases.flatMap(({ power, aliases }) => aliases.map((alias) => [alias, power])),
);

function normalize(value: string) {
  return value
    .normalize("NFC")
    .replace(/\p{Bidi_Control}/gu, "")
    .replace(/\p{Zs}/gu, " ");
}

type Coefficient = { whole: string; fraction: string };
type CompactAffix = { prefix: string; suffix: string; power: number };
const coefficientPartTypes = new Set(["integer", "group", "decimal", "fraction"]);

/** Read localized compact affixes and plural forms from the runtime's locale data. */
function getCompactAffixes(locale: string, ascii: (text: string) => string, decimal: string) {
  const affixes = new Map<string, CompactAffix>();
  for (const compactDisplay of ["short", "long"] as const) {
    const formatter = new Intl.NumberFormat(locale, {
      notation: "compact",
      compactDisplay,
      maximumFractionDigits: 6,
      useGrouping: false,
    });
    for (let exponent = 3; exponent <= 15; exponent++) {
      const unit = 10 ** exponent;
      // Include fractions and several CLDR plural categories.
      for (const count of [1, 1.1, 1.5, 2, 3, 5, 11, 21, 101]) {
        const sample = Math.round(unit * count);
        if (!Number.isSafeInteger(sample)) continue;
        const parts = formatter.formatToParts(sample);
        const start = parts.findIndex(({ type }) => type === "integer");
        if (start === -1 || !parts.some(({ type }) => type === "compact")) continue;
        let end = start;
        while (parts[end + 1] && coefficientPartTypes.has(parts[end + 1]!.type)) end++;
        const prefix = normalize(
          parts
            .slice(0, start)
            .map(({ value }) => value)
            .join(""),
        ).trim();
        const suffix = normalize(
          parts
            .slice(end + 1)
            .map(({ value }) => value)
            .join(""),
        ).trim();
        const coefficient = Number(
          ascii(
            parts
              .slice(start, end + 1)
              .map(({ value }) => value)
              .join(""),
          ).replace(decimal, "."),
        );
        const power = Math.round(Math.log10(sample / coefficient));
        // Only accept patterns whose affix represents an exact decimal scale.
        if (power < 1 || Math.round(coefficient * 10 ** power) !== sample) continue;
        // A typed abbreviation can omit its final period.
        const entry = {
          prefix: prefix.toLowerCase(),
          suffix: suffix.toLowerCase().replace(/\.$/, ""),
          power,
        };
        affixes.set(JSON.stringify(entry), entry);
      }
    }
  }
  return [...affixes.values()];
}

function expand({ whole, fraction }: Coefficient, power: number) {
  const digits = (whole + fraction).padEnd(whole.length + power, "0");
  const point = whole.length + power;
  return {
    integer: BigInt(digits.slice(0, point) || "0"),
    fraction: digits.slice(point).replace(/0+$/, ""),
  };
}

/** Parse a localized price or arithmetic expression with a nonnegative result. */
export function parsePriceInput(input: string, locale: string) {
  const text = normalize(input).trim();
  if (!text || text.length > 1024) return;
  // Invalid locale tags must leave the original input intact.
  let formatter: Intl.NumberFormat;
  try {
    formatter = new Intl.NumberFormat(locale);
  } catch (error) {
    if (error instanceof RangeError) return;
    throw error;
  }
  const grouping = new Intl.NumberFormat(locale, { useGrouping: true });
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  const decimal = formatter.formatToParts(1.1).find(({ type }) => type === "decimal")!.value;
  const group = normalize(
    grouping.formatToParts(1000000).find(({ type }) => type === "group")!.value,
  );
  const localDigits = Array.from({ length: 10 }, (_, digit) => digits.format(digit));
  const ascii = (value: string) =>
    localDigits.reduce(
      (result, digit, index) => result.replaceAll(digit, String(index)),
      normalize(value),
    );

  function parseCoefficient(value: string): Coefficient | undefined {
    const [integer = "", fraction = "", ...rest] = ascii(value).split(decimal);
    const whole = integer.replaceAll(group, "");
    if (
      rest.length ||
      whole.length + fraction.length > 256 ||
      !/^\d*$/.test(whole) ||
      !/^\d*$/.test(fraction) ||
      !(whole || fraction)
    )
      return;
    if (integer !== whole && (!whole || integer !== ascii(grouping.format(BigInt(whole))))) return;
    return { whole, fraction };
  }

  function format({ integer, fraction }: ReturnType<typeof expand>) {
    const whole = String(integer);
    if (whole.length + fraction.length > 256) return;
    return {
      amount: fraction ? `${whole}.${fraction}` : whole,
      formatted:
        formatter.format(integer) +
        (fraction
          ? decimal + Array.from(fraction, (digit) => localDigits[Number(digit)]).join("")
          : ""),
    };
  }

  let localized: ReturnType<typeof getCompactAffixes> | undefined;
  function readAmount(token: string) {
    const plain = parseCoefficient(token);
    if (plain) return expand(plain, 0);

    const lower = token.toLowerCase();
    const localText = lower.replace(/\.$/, "");
    const matches = new Map<string, ReturnType<typeof expand>>();
    localized ??= getCompactAffixes(locale, ascii, decimal);
    for (const { prefix, suffix, power } of localized) {
      if (!localText.startsWith(prefix) || !localText.endsWith(suffix)) continue;
      const coefficient = parseCoefficient(
        localText.slice(prefix.length, localText.length - suffix.length).trim(),
      );
      if (!coefficient) continue;
      const price = expand(coefficient, power);
      matches.set(`${price.integer}.${price.fraction}`, price);
    }
    // A locale's own suffix takes priority, and conflicting local readings stay uncommitted.
    if (matches.size) return matches.size === 1 ? matches.values().next().value : undefined;

    const match = /^(.*?)\s*([a-z]+)\.?$/u.exec(lower);
    if (!match?.[1] || !match[2]) return;
    const coefficient = parseCoefficient(match[1]);
    const power = suffixPowers.get(match[2]);
    if (coefficient && power !== undefined) return expand(coefficient, power);
  }

  // A lone amount uses the same parser as each operand in an expression.
  const price = /[+*/()−×÷-]/u.test(text)
    ? evaluatePriceExpression(text, readAmount)
    : readAmount(text);
  if (price) return format(price);
}
