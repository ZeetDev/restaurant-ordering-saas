"use client";

import { type BusinessProfile } from "@/lib/business-setup";

import { AdminSelect } from "@/components/admin/admin-ui";

import { businessTypes } from "@/data/static/business-locales";

import { OwnerField } from "./owner-setup-fields";
import { SignupLocationFields } from "./signup-location-fields";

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
  const change = (key: keyof BusinessProfile, text: string) => onChange({ ...value, [key]: text });
  return (
    <div className="grid gap-8">
      {section !== "contact" && (
        <>
          <section className="grid gap-5" aria-labelledby="business-location-title">
            <h2 id="business-location-title" className="text-title-large font-bold">
              Where you do business
            </h2>
            <SignupLocationFields
              prefix="setup"
              country={value.country}
              currency={value.currency}
              onChange={(locale) => onChange({ ...value, ...locale })}
              errors={errors}
              currencyLocked={currencyLocked}
            />
            {currencyLocked && (
              <p className="text-body-small text-muted-foreground">
                Your currency is fixed while your menu has saved prices. Remove those items before
                choosing another currency.
              </p>
            )}
          </section>
          <section
            className="grid gap-5 border-t border-border pt-8"
            aria-labelledby="business-identity-title"
          >
            <h2 id="business-identity-title" className="text-title-large font-bold">
              Your business
            </h2>
            <div>
              <AdminSelect
                id="setup-businessType"
                label="Type of food business"
                value={value.businessType}
                options={[{ value: "", label: "Choose a business type" }, ...businessTypes]}
                onChange={(next) => change("businessType", next)}
                invalid={!!errors.businessType}
                describedBy={errors.businessType ? "setup-businessType-error" : undefined}
              />
              {errors.businessType && (
                <p
                  id="setup-businessType-error"
                  className="mt-2 text-body-small text-on-error-container"
                >
                  {errors.businessType}
                </p>
              )}
            </div>
            <OwnerField
              id="setup-name"
              label="Business name"
              required
              maxLength={80}
              autoComplete="organization"
              value={value.name}
              error={errors.name}
              onChange={(event) => change("name", event.target.value)}
              placeholder="The name your guests know"
            />
            <OwnerField
              id="setup-outlet"
              label="Outlet name"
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
          <h2 id="business-contact-title" className="text-title-large font-bold">
            Contact information
          </h2>
          <OwnerField
            id="setup-ownerName"
            label="Owner full name"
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
