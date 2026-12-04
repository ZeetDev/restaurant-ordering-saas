"use client";

import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/m3e/input-group";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { editRestaurantPhone, nationalPhoneDigits, phoneFieldLocale } from "@/lib/restaurant-phone";

import { AuthField, fieldDescription } from "./auth-field";

// @icons call contact_mail
export function RestaurantPhoneField({
  id,
  label,
  country,
  value,
  onChange,
  error,
  required,
  allowEmail = false,
}: {
  id: string;
  label: string;
  country: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  allowEmail?: boolean;
}) {
  const { prefix, placeholder } = phoneFieldLocale(country);
  const phone = !allowEmail || /^\+?[\d\s().-]+$/.test(value);
  const showPrefix = phone && !!prefix;
  return (
    <AuthField id={id} label={label} error={error}>
      <InputGroup>
        <InputGroupAddon>
          <Icon name={phone ? "call" : "contact_mail"} aria-hidden="true" />
          {showPrefix && (
            <Typography
              as="span"
              id={`${id}-calling-code`}
              variant="B2"
              className="whitespace-nowrap"
            >
              {prefix}
            </Typography>
          )}
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          type={allowEmail ? "text" : "tel"}
          inputMode={allowEmail ? undefined : "numeric"}
          autoComplete="off"
          data-bwignore="true"
          spellCheck={false}
          placeholder={phone ? placeholder : "alex@example.com"}
          required={required}
          maxLength={allowEmail ? 120 : 40}
          value={phone ? nationalPhoneDigits(value) : value}
          aria-invalid={!!error}
          aria-describedby={
            [showPrefix ? `${id}-calling-code` : undefined, fieldDescription(id, error)]
              .filter(Boolean)
              .join(" ") || undefined
          }
          onChange={(event) => {
            const input = event.target.value;
            onChange(allowEmail ? input : editRestaurantPhone(input, country));
          }}
        />
      </InputGroup>
    </AuthField>
  );
}
