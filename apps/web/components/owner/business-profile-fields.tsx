"use client";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { type BusinessProfile } from "@/lib/business-setup";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { businessTypes } from "@/data/static/business-locales";

import { OwnerField } from "./owner-setup-fields";
import { SignupLocationFields } from "./signup-location-fields";

const businessTypeOptions = [{ value: "", label: "Choose a business type" }, ...businessTypes];

export function BusinessProfileFields({
  value,
  onChange,
  errors,
  currencyLocked = false,
  section = "all",
}: {
  value: BusinessProfile;
  onChange: (next: BusinessProfile) => void;
  errors: Record<string, string>;
  currencyLocked?: boolean;
  section?: "restaurant" | "contact" | "all";
}) {
  const { feedback } = useHaptics();
  const change = (key: keyof BusinessProfile, text: string) => onChange({ ...value, [key]: text });
  return (
    <div className="grid gap-8">
      {section !== "contact" && (
        <>
          <section className="grid gap-5" aria-labelledby="business-location-title">
            <Typography as="h2" variant="S1" id="business-location-title">
              Where you do business
            </Typography>
            <SignupLocationFields
              prefix="setup"
              country={value.country}
              currency={value.currency}
              onChange={(locale) => onChange({ ...value, ...locale })}
              errors={errors}
              currencyLocked={currencyLocked}
            />
            {currencyLocked && (
              <Typography variant="Caption" tone="muted">
                Your currency is fixed while your menu has saved prices. Remove those items before
                choosing another currency.
              </Typography>
            )}
          </section>
          <section
            className="grid gap-5 border-t border-border pt-8"
            aria-labelledby="business-identity-title"
          >
            <Typography as="h2" variant="S1" id="business-identity-title">
              Your business
            </Typography>
            <AuthField
              id="setup-businessType"
              label="Type of food business"
              error={errors.businessType}
            >
              <Select
                items={businessTypeOptions}
                value={value.businessType || null}
                onValueChange={(next) => {
                  if ((next ?? "") === value.businessType) return;
                  change("businessType", next ?? "");
                  feedback("selection");
                }}
              >
                <SelectTrigger
                  id="setup-businessType"
                  leadingIcon={<Icon name="storefront" />}
                  aria-invalid={!!errors.businessType}
                  aria-describedby={fieldDescription("setup-businessType", errors.businessType)}
                >
                  <SelectValue placeholder="Choose a business type" />
                </SelectTrigger>
                <SelectContent>
                  {businessTypeOptions.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </AuthField>
            <OwnerField
              id="setup-name"
              label="Business name"
              required
              maxLength={80}
              autoComplete="organization"
              value={value.name}
              error={errors.name}
              onChange={(event) => change("name", event.target.value)}
              placeholder="The Green Table"
              leftIcon={<Icon name="storefront" />}
            />
            <OwnerField
              id="setup-outlet"
              label="Outlet name"
              placeholder="Market Square"
              leftIcon={<Icon name="location_on" />}
              required
              maxLength={80}
              value={value.outlet}
              error={errors.outlet}
              hint="For example, Main outlet, Market square or your stall’s location."
              onChange={(event) => change("outlet", event.target.value)}
            />
            <OwnerField
              id="setup-address"
              label="Address or usual location"
              placeholder="12 Market Road, Ahmedabad 380001"
              leftIcon={<Icon name="location_on" />}
              multiline
              required
              maxLength={240}
              autoComplete="street-address"
              value={value.address}
              error={errors.address}
              hint="Include the street, city and postal code where applicable. For a mobile stall, use your usual service location."
              onChange={(event) => change("address", event.target.value)}
            />
          </section>
        </>
      )}
      {section !== "restaurant" && (
        <section className="grid gap-5" aria-labelledby="business-contact-title">
          <Typography as="h2" variant="S1" id="business-contact-title">
            Contact information
          </Typography>
          <OwnerField
            id="setup-ownerName"
            label="Owner full name"
            placeholder="Alex Morgan"
            leftIcon={<Icon name="person" />}
            required
            maxLength={80}
            autoComplete="name"
            value={value.ownerName}
            error={errors.ownerName}
            onChange={(event) => change("ownerName", event.target.value)}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <OwnerField
              id="setup-phone"
              label="Business phone"
              placeholder="+91 98765 43210"
              leftIcon={<Icon name="call" />}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              maxLength={40}
              value={value.phone}
              error={errors.phone}
              hint="Include your country calling code."
              onChange={(event) => change("phone", event.target.value)}
            />
            <OwnerField
              id="setup-email"
              label="Business contact email"
              placeholder="hello@example.com"
              leftIcon={<Icon name="mail" />}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              required
              maxLength={120}
              value={value.email}
              error={errors.email}
              onChange={(event) => change("email", event.target.value)}
            />
          </div>
        </section>
      )}
    </div>
  );
}
