"use client";

import { useRef, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Label } from "@workspace/ui/components/m3e/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { type parsePriceInput, priceScaleAliases } from "@workspace/ui/lib/price-input";

import { priceInputLocales, priceScaleExamples } from "@/data/static/price-input-showcase";

type Locale = (typeof priceInputLocales)[number]["value"];
type Price = NonNullable<ReturnType<typeof parsePriceInput>>;
type Result = Price | "invalid" | undefined;

function PriceResult({ price, locale }: { price: Price; locale: Locale }) {
  const value = Number(price.amount);
  const fraction = price.amount.split(".")[1]?.length ?? 0;
  // SlidingNumber takes a JS number and animates Latin digits. Keep exact text for other values.
  const canAnimate =
    /^[\d.,\p{Zs}]+$/u.test(price.formatted) &&
    value < 1e12 &&
    fraction <= 6 &&
    value.toFixed(fraction) === price.amount;

  if (!canAnimate) return <bdi>{price.formatted}</bdi>;

  const standard = new Intl.NumberFormat(locale).formatToParts(1.1);
  const separator = standard.find(({ type }) => type === "decimal")?.value;
  return (
    <>
      <span className="sr-only">{price.formatted}</span>
      <span aria-hidden="true" className="inline-block max-w-full">
        <SlidingNumber
          value={value}
          locale={locale}
          useGrouping
          decimalPlaces={fraction}
          decimalSeparator={separator}
        />
      </span>
    </>
  );
}

export function PriceInputShowcase() {
  const input = useRef<HTMLInputElement>(null);
  const commitReceived = useRef(false);
  const [locale, setLocale] = useState<Locale>("en-US");
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result>();
  const activeLocale = priceInputLocales.find((item) => item.value === locale)!;

  function loadExample(example: string, nextLocale: Locale) {
    hapticFeedback("selection");
    setLocale(nextLocale);
    commitReceived.current = false;
    setValue(example);
    setResult(undefined);
    input.current?.focus();
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby="price-playground" className="space-y-4">
        <h2 id="price-playground" className="text-headline-small">
          Try an amount
        </h2>
        <div className="grid gap-6 rounded-3xl bg-surface-container p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5">
            <Select<Locale>
              items={priceInputLocales.map(({ value, label }) => ({ value, label }))}
              value={locale}
              onValueChange={(next) => {
                if (!next || next === locale) return;
                hapticFeedback("selection");
                setLocale(next);
                setValue("");
                setResult(undefined);
              }}
            >
              <SelectTrigger
                aria-label="Number format"
                label="Number format"
                leadingIcon={<Icon name="public" />}
              >
                <SelectValue placeholder="English · US" />
              </SelectTrigger>
              <SelectContent align="start">
                {priceInputLocales.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="space-y-2">
              <Label htmlFor="showcase-price">Amount</Label>
              <Input
                ref={input}
                id="showcase-price"
                variant="price"
                priceLocale={locale}
                value={value}
                placeholder={locale === "en-US" ? "1k + 250" : activeLocale.examples[0]}
                aria-describedby="showcase-price-help"
                aria-invalid={result === "invalid" || undefined}
                onChange={(event) => {
                  commitReceived.current = false;
                  setValue(event.currentTarget.value);
                  setResult(undefined);
                }}
                onPriceCommit={(price) => {
                  commitReceived.current = true;
                  setValue(price.formatted);
                  setResult(price);
                }}
                onBlur={(event) => {
                  if (!commitReceived.current) {
                    setResult(event.currentTarget.value.trim() ? "invalid" : undefined);
                  }
                  commitReceived.current = false;
                }}
              />
              <p
                id="showcase-price-help"
                className={
                  result === "invalid"
                    ? "text-body-small text-error"
                    : "text-body-small text-on-surface-variant"
                }
              >
                {result === "invalid"
                  ? "Check the amount, separators, or operators and try again."
                  : "Use +, −, ×, ÷, or parentheses. Press Enter or Tab, or click away to calculate."}
              </p>
            </div>
          </div>
          <div
            role="status"
            className="min-w-0 rounded-2xl bg-secondary-container p-5 text-on-secondary-container sm:p-6"
          >
            <p className="text-label-large">Result</p>
            {result && result !== "invalid" ? (
              <>
                <p className="mt-3 text-headline-medium wrap-anywhere tabular-nums">
                  <PriceResult price={result} locale={locale} />
                </p>
                <dl className="mt-5 space-y-1">
                  <dt className="text-label-medium">Decimal value</dt>
                  <dd className="text-body-medium wrap-anywhere tabular-nums">{result.amount}</dd>
                </dl>
              </>
            ) : (
              <p className="mt-3 text-body-large">
                {result === "invalid"
                  ? "Check the amount and try again."
                  : "Your result will appear here."}
              </p>
            )}
          </div>
        </div>
        <div
          className="flex flex-wrap gap-2"
          aria-label="Examples for the selected number format"
          role="group"
        >
          {activeLocale.examples.map((example) => (
            <Button
              key={example}
              variant="tonal"
              onClick={() => loadExample(example, locale)}
              aria-label={`Try ${example}`}
            >
              <bdi>{example}</bdi>
            </Button>
          ))}
        </div>
      </section>

      <section aria-labelledby="price-shorthand" className="space-y-4">
        <h2 id="price-shorthand" className="text-headline-small">
          Shorthand reference
        </h2>
        <p className="max-w-2xl text-body-medium text-on-surface-variant">
          Use any letter case, with or without a space. The selected locale takes priority when the
          same abbreviation has different meanings. These examples use English (US).
        </p>
        <dl className="divide-y divide-outline-variant border-y border-outline-variant">
          {priceScaleAliases.map(({ power, label, aliases }) => (
            <div
              key={power}
              className="grid items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[minmax(8rem,1fr)_minmax(0,2fr)_auto]"
            >
              <dt className="text-title-medium">{label}</dt>
              <dd className="text-body-medium text-on-surface-variant">{aliases.join(", ")}</dd>
              <dd>
                <Button
                  variant="text"
                  onClick={() => loadExample(priceScaleExamples[power], "en-US")}
                  aria-label={`Try ${priceScaleExamples[power]}`}
                >
                  {priceScaleExamples[power]}
                </Button>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="price-locales" className="space-y-4">
        <h2 id="price-locales" className="text-headline-small">
          Examples by locale
        </h2>
        <p className="max-w-2xl text-body-medium text-on-surface-variant">
          Pick an example to load its number format and amount. Local shorthand follows the
          browser&apos;s number-format data.
        </p>
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {priceInputLocales.map(({ value, label, examples }) => (
            <li key={value} className="min-w-0 border-b border-outline-variant py-4">
              <h3 className="mb-2 text-title-medium">{label}</h3>
              <div className="flex flex-wrap gap-2">
                {examples.map((example) => (
                  <Button
                    key={example}
                    variant="outlined"
                    onClick={() => loadExample(example, value)}
                    aria-label={`Try ${example} in ${label}`}
                  >
                    <bdi>{example}</bdi>
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
