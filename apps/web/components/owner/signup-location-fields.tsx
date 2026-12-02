"use client";

import { useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/m3e/combobox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { InputGroupAddon } from "@workspace/ui/components/m3e/input-group";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";
import * as CountryFlags from "country-flag-icons/react/3x2";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { businessCountries, businessCurrencies } from "@/data/static/business-locales";
import { countryCurrencies } from "@/data/static/country-currencies";

const countryOptions = businessCountries.map((option) => option.value);
const currencyOptions = businessCurrencies.map((option) => option.value);
const countryLabels = Object.fromEntries(
  businessCountries.map((option) => [option.value, option.label]),
);
const currencyLabels = Object.fromEntries(
  businessCurrencies.map((option) => [option.value, option.label.replace(/^[A-Z]{3} · /, "")]),
);

type BusinessLocale = { country: string; currency: string };

export function CountryFlag({ country }: { country: string }) {
  const Flag = CountryFlags[country as keyof typeof CountryFlags];
  return Flag ? <Flag aria-hidden="true" focusable="false" className="size-6 shrink-0" /> : null;
}

export function SignupLocationFields({
  country,
  currency,
  onChange,
  errors = {},
  disabled = false,
  currencyLocked = false,
  prefix = "signup",
}: {
  country: string;
  currency: string;
  onChange: (locale: BusinessLocale) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
  currencyLocked?: boolean;
  prefix?: string;
}) {
  const [editingCurrency, setEditingCurrency] = useState(false);
  const { feedback } = useHaptics();
  const countryId = `${prefix}-country`;
  const currencyId = `${prefix}-currency`;
  const showCurrencyCombobox =
    !currencyLocked && (editingCurrency || !!errors.currency || (!!country && !currency));
  const currencyLabel = currencyLabels[currency];
  return (
    <>
      <AuthField id={countryId} label="Country or territory" error={errors.country}>
        <Combobox
          name="country"
          autoComplete="country"
          items={countryOptions}
          itemToStringLabel={(value) => countryLabels[value] ?? value}
          value={country || null}
          required
          disabled={disabled}
          onOpenChange={(_, details) => {
            if (details.reason === "trigger-press") feedback("selection");
          }}
          onValueChange={(value) => {
            if ((value ?? "") === country) return;
            feedback("selection");
            onChange({
              country: value ?? "",
              currency: currencyLocked ? currency : (countryCurrencies[value ?? ""] ?? ""),
            });
            setEditingCurrency(false);
          }}
        >
          <ComboboxInput
            id={countryId}
            aria-invalid={!!errors.country}
            aria-describedby={fieldDescription(countryId, errors.country)}
            placeholder="India"
            disabled={disabled}
            showClear
          >
            <InputGroupAddon align="inline-start">
              {country ? <CountryFlag country={country} /> : <Icon name="public" />}
            </InputGroupAddon>
          </ComboboxInput>

          <ComboboxContent>
            <ComboboxEmpty>No countries found.</ComboboxEmpty>
            <ComboboxList>
              {(value: string) => (
                <ComboboxItem key={value} value={value}>
                  <CountryFlag country={value} />
                  {countryLabels[value]}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </AuthField>
      {showCurrencyCombobox ? (
        <AuthField id={currencyId} label="Menu currency" error={errors.currency}>
          <Combobox
            name="currency"
            items={currencyOptions}
            itemToStringLabel={(value) => currencyLabels[value] ?? value}
            value={currency || null}
            required
            disabled={disabled}
            onOpenChange={(_, details) => {
              if (details.reason === "trigger-press") feedback("selection");
            }}
            onValueChange={(value) => {
              if ((value ?? "") === currency) return;
              feedback("selection");
              onChange({ country, currency: value ?? "" });
            }}
          >
            <ComboboxInput
              id={currencyId}
              aria-invalid={!!errors.currency}
              aria-describedby={fieldDescription(currencyId, errors.currency)}
              placeholder="Indian Rupee"
              disabled={disabled}
              showClear
            >
              <InputGroupAddon align="inline-start">
                <Icon name="payments" />
              </InputGroupAddon>
            </ComboboxInput>

            <ComboboxContent>
              <ComboboxEmpty>No currencies found.</ComboboxEmpty>
              <ComboboxList>
                {(value: string) => (
                  <ComboboxItem key={value} value={value}>
                    {currencyLabels[value]}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </AuthField>
      ) : (
        <div className="grid gap-2">
          <input type="hidden" name="currency" value={currency} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <Typography variant="Caption" tone="muted">
                Menu currency
              </Typography>
              <Typography variant="B2" aria-live="polite" className="wrap-anywhere">
                {currencyLabel ?? "Selected with your country"}
              </Typography>
            </div>
            {country && !currencyLocked && (
              <IconTooltip
                icon="edit"
                label="Change currency"
                render={
                  <Button
                    size="icon"
                    aria-label="Change currency"
                    type="button"
                    variant="ghost"
                    disabled={disabled}
                    onClick={() => {
                      feedback("tap");
                      setEditingCurrency(true);
                      requestAnimationFrame(() => document.getElementById(currencyId)?.focus());
                    }}
                  >
                    <Icon name="edit" aria-hidden="true" />
                  </Button>
                }
              />
            )}
          </div>
          {currencyLocked && (
            <Typography variant="Caption" tone="muted">
              Currency is locked by saved menu prices.
            </Typography>
          )}
        </div>
      )}
    </>
  );
}
