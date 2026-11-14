"use client";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { businessCountries, businessCurrencies } from "@/data/static/business-locales";

const selectClass =
  "h-(--height-md) w-full min-w-0 rounded-control border border-input bg-card px-4 text-(length:--font-size-md) font-(--font-weight-md) text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-restaurant-error";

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
        <select
          id={countryId}
          name="country"
          autoComplete="country"
          value={country}
          onChange={(event) => onChange("country", event.target.value)}
          required
          disabled={disabled}
          className={selectClass}
          aria-invalid={!!errors.country}
          aria-describedby={fieldDescription(countryId, errors.country)}
        >
          <option value="">Choose country</option>
          {businessCountries.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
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
        <select
          id={currencyId}
          name="currency"
          value={currency}
          onChange={(event) => onChange("currency", event.target.value)}
          required
          disabled={disabled || currencyLocked}
          className={selectClass}
          aria-invalid={!!errors.currency}
          aria-describedby={fieldDescription(currencyId, errors.currency, true)}
        >
          <option value="">Choose currency</option>
          {businessCurrencies.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {currencyLocked && <input type="hidden" name="currency" value={currency} />}
      </AuthField>
    </>
  );
}
