import assert from "node:assert/strict";
import { test } from "node:test";

import { parsePriceInput, priceScaleAliases } from "./price-input.ts";

test("accepts every shared alias with case, spacing and fractional coefficients", () => {
  for (const { power, aliases } of priceScaleAliases) {
    const amount = String(125n * 10n ** BigInt(power - 2));
    for (const alias of aliases) {
      for (const text of [`1.25${alias}`, ` 1.25 ${alias.toUpperCase()} `, `1.25 ${alias}.`]) {
        assert.equal(parsePriceInput(text, "en-US")?.amount, amount, text);
      }
    }
  }
});

test("honors regional digits, grouping, decimal separators and compact patterns", () => {
  const cases = [
    ["1", "en-US", "1", "1"],
    ["10,000", "en-US", "10000", "10,000"],
    ["1.5 thousand", "en-US", "1500", "1,500"],
    [".5m", "en-US", "500000", "500,000"],
    ["1 lakh", "en-IN", "100000", "1,00,000"],
    ["12,34,567.89", "en-IN", "1234567.89", "12,34,567.89"],
    ["१.५ लाख", "hi-IN-u-nu-deva", "150000", "१,५०,०००"],
    ["12 345,67", "fr-FR", "12345.67", "12\u202f345,67"],
    ["1 billion", "en-US", "1000000000", "1,000,000,000"],
    ["1 billion", "fr-FR", "1000000000000", "1\u202f000\u202f000\u202f000\u202f000"],
    ["1 B", "es-ES", "1000000000000", "1.000.000.000.000"],
    ["1,5 mil", "es-ES", "1500", "1500"],
    ["1.500", "es-ES", "1500", "1500"],
    ["2 mil millones", "es-ES", "2000000000", "2.000.000.000"],
    ["2,5 Mio", "de-DE", "2500000", "2.500.000"],
    ["2,5 Mio.", "de-DE", "2500000", "2.500.000"],
    ["٢٫٥ ألف", "ar-EG", "2500", "٢٬٥٠٠"],
    ["1.25万", "ja-JP", "12500", "12,500"],
    ["2亿", "zh-CN", "200000000", "200,000,000"],
    ["1.25만", "ko-KR", "12500", "12,500"],
    ["elfu 1.5", "sw-KE", "1500", "1,500"],
  ];

  for (const [text, locale, amount, formatted] of cases) {
    const price = parsePriceInput(text, locale);
    assert.deepEqual(price, { amount, formatted }, `${locale}: ${text}`);
    assert.deepEqual(parsePriceInput(formatted, locale), price);
  }
});

test("retains decimal precision and rejects malformed or mixed notation", () => {
  const exact = "9007199254740993.000000000000000001";
  assert.equal(parsePriceInput(exact, "en-US")?.amount, exact);
  assert.equal(
    parsePriceInput("9007199254.740993000001m", "en-US")?.amount,
    "9007199254740993.000001",
  );
  assert.equal(parsePriceInput("0m", "en-US")?.amount, "0");
  assert.equal(parsePriceInput("1k", "en_US"), undefined);
  for (const input of [
    "",
    "-1",
    "1,23",
    "1.2.3k",
    "1 mil",
    "1usd",
    "1e3",
    "1k 200",
    "1 constructor",
    "1234,567",
  ]) {
    assert.equal(parsePriceInput(input, "en-US"), undefined, input);
  }
});

test("calculates localized prices with precedence, parentheses, and exact intermediate values", () => {
  const cases = [
    ["1k + 250", "en-US", "1250", "1,250"],
    ["(2.5k - 500) / 2", "en-US", "1000", "1,000"],
    ["3 × 4.25", "en-US", "12.75", "12.75"],
    ["1 + 2 * 3", "en-US", "7", "7"],
    ["20 / 5 / 2", "en-US", "2", "2"],
    ["2 - 5 + 4", "en-US", "1", "1"],
    ["2 * -(1 - 3)", "en-US", "4", "4"],
    ["2.01 − 2", "en-US", "0.01", "0.01"],
    ["0.1 + 0.2", "en-US", "0.3", "0.3"],
    ["2 ÷ 3 * 3", "en-US", "2", "2"],
    ["1 / 6", "en-US", "0.166666666667", "0.166666666667"],
    [
      "1 / 1099511627776",
      "en-US",
      "0.0000000000009094947017729282379150390625",
      "0.0000000000009094947017729282379150390625",
    ],
    ["9007199254740993+0.01", "en-US", "9007199254740993.01", "9,007,199,254,740,993.01"],
    ["1,5k + 250,75", "de-DE", "1750.75", "1.750,75"],
    ["1 lakh + 25k", "en-IN", "125000", "1,25,000"],
    ["١٫٥ ألف ÷ ٣", "ar-EG", "500", "٥٠٠"],
  ];
  for (const [text, locale, amount, formatted] of cases) {
    assert.deepEqual(parsePriceInput(text, locale), { amount, formatted }, text);
  }
});

test("rejects invalid calculations without committing a price", () => {
  for (const text of [
    "1 / 0",
    "1/(3-3) + 5",
    "1 - 2",
    "1 +",
    "(1 + 2",
    "1 + 2)",
    "1(2+3)",
    "1 ** 2",
    "1,23 + 5",
  ]) {
    assert.equal(parsePriceInput(text, "en-US"), undefined, text);
  }
});
