"use client";

import {
  NativeSelect as NativeM3Select,
  NativeSelectOption as NativeM3SelectOption,
} from "@workspace/ui/components/m3e/native-select";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { businessCountries, businessCurrencies } from "@/data/static/business-locales";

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
  onChange: (field: "country" | "currency", value: string) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
  currencyLocked?: boolean;
  prefix?: string;
}) {
  const countryId = `${prefix}-country`;
  const currencyId = `${prefix}-currency`;
  return (
    <>
      <AuthField id={countryId} label="Country or territory" error={errors.country}>
        <NativeM3Select
          id={countryId}
          name="country"
          autoComplete="country"
          value={country}
          onChange={(event) => onChange("country", event.target.value)}
          required
          disabled={disabled}
          aria-invalid={!!errors.country}
          aria-describedby={fieldDescription(countryId, errors.country)}
        >
          <NativeM3SelectOption value="">Choose country</NativeM3SelectOption>
          {businessCountries.map((option) => (
            <NativeM3SelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeM3SelectOption>
          ))}
        </NativeM3Select>
      </AuthField>
      <AuthField
        id={currencyId}
        label="Menu currency"
        error={errors.currency}
        hint={
          currencyLocked
            ? "Currency is fixed while your menu has saved items. Remove them before choosing another currency."
            : "Your menu prices will use this currency."
        }
      >
        <NativeM3Select
          id={currencyId}
          name="currency"
          value={currency}
          onChange={(event) => onChange("currency", event.target.value)}
          required
          disabled={disabled || currencyLocked}
          aria-invalid={!!errors.currency}
          aria-describedby={fieldDescription(currencyId, errors.currency, true)}
        >
          <NativeM3SelectOption value="">Choose currency</NativeM3SelectOption>
          {businessCurrencies.map((option) => (
            <NativeM3SelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeM3SelectOption>
          ))}
        </NativeM3Select>
        {currencyLocked && <input type="hidden" name="currency" value={currency} />}
      </AuthField>
    </>
  );
}
