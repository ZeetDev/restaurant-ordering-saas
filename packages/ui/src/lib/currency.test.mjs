import assert from "node:assert/strict";
import test from "node:test";

import { formatMoney, roundMoney } from "./currency.ts";

test("payment summaries preserve paise for totals, methods, and floating sums", () => {
  assert.equal(formatMoney(16970 + 166.5), "₹17,136.50");
  assert.equal(formatMoney(5390 + 166.5), "₹5,556.50");
  assert.equal(formatMoney(0), "₹0.00");
  assert.equal(formatMoney(0.1 + 0.2), "₹0.30");
  assert.equal(roundMoney(0.1 + 0.2), 0.3);
  assert.equal(formatMoney(-166.5), "-₹166.50");
});

test("shared chart currency options retain locale and decimal precision", () => {
  assert.equal(formatMoney(166.5, { currency: "USD", locale: "en-US" }), "$166.50");
  assert.equal(formatMoney(166.5, { currency: "EUR", locale: "de-DE" }), "166,50 €");
});
