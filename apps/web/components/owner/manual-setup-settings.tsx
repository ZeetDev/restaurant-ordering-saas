"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardHeader } from "@workspace/ui/components/m3e/card";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Label } from "@workspace/ui/components/m3e/label";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { TimePickerModal } from "@workspace/ui/components/m3e/time-picker";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  type ManualSetup,
  previewBill,
  timezoneForCountry,
  timezonesForCountry,
} from "@/lib/manual-setup-preview";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { setupTeamRoles } from "@/data/static/manual-setup";

import { BusinessMoneyValue } from "./business-money-value";
import { OwnerField, SetupValue } from "./owner-setup-fields";

type Props = {
  value: ManualSetup;
  update: (change: (value: ManualSetup) => ManualSetup) => void;
  errors: Record<string, string>;
};
export function ManualServiceSettings({
  value,
  update,
  errors,
  country,
}: Props & { country: string }) {
  const { feedback } = useHaptics();
  const [sameHours, setSameHours] = useState(false);
  const service = value.service;
  const timezone = timezoneForCountry(country, service.timezone);
  const countryZones = timezonesForCountry(country);
  const timezones = countryZones.length ? countryZones : timezone ? [timezone] : [];
  const sourceDay = service.days.find((day) => day.open) ?? service.days[0];
  const changeDays = (change: (days: typeof service.days) => typeof service.days) =>
    update((current) => ({
      ...current,
      service: { ...current.service, days: change(current.service.days) },
    }));
  return (
    <div className="space-y-8">
      <section aria-labelledby="hours-title" className="space-y-4">
        <div>
          <Typography as="h2" variant="S1" id="hours-title">
            Ordering hours
          </Typography>
          <Typography variant="B2" tone="muted" className="mt-2">
            Guests can order during these hours. A closing time before opening means the next day.
          </Typography>
        </div>
        {timezones.length ? (
          <AuthField id="setup-timezone" label="Restaurant timezone" error={errors.timezone}>
            <Select
              value={timezone || null}
              onValueChange={(next) => {
                if (!next || !timezones.includes(next) || next === timezone) return;
                update((current) => ({
                  ...current,
                  service: { ...current.service, timezone: next },
                }));
                feedback("selection");
              }}
            >
              <SelectTrigger
                id="setup-timezone"
                leadingIcon={<Icon name="public" />}
                aria-invalid={!!errors.timezone}
                aria-describedby={fieldDescription("setup-timezone", errors.timezone)}
                className="w-full"
              >
                <SelectValue placeholder="Choose a timezone">
                  {timezone.replaceAll("_", " ")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {timezones.map((zone) => (
                  <SelectItem key={zone} value={zone}>
                    {zone.replaceAll("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </AuthField>
        ) : (
          <Typography
            as={Link}
            href="/onboarding"
            id="setup-timezone"
            variant="B2"
            tone="link"
            onClick={() => feedback("selection")}
          >
            Choose a country to set your restaurant timezone
          </Typography>
        )}
        {errors.hours && (
          <Typography variant="B2" tone="error" id="setup-hours" role="alert">
            {errors.hours}
          </Typography>
        )}
        <div className="flex items-start gap-4 rounded-2xl bg-surface-container-low p-4">
          <Switch
            id="setup-same-hours"
            icons
            checked={sameHours}
            aria-describedby="setup-same-hours-help"
            onCheckedChange={(checked) => {
              setSameHours(checked);
              if (checked && sourceDay) {
                const { from, to } = sourceDay;
                changeDays((days) => days.map((day) => ({ ...day, from, to })));
              }
              feedback("selection");
            }}
          />
          <div>
            <Label htmlFor="setup-same-hours">Same hours for all days</Label>
            <Typography id="setup-same-hours-help" variant="B2" tone="muted">
              {sameHours
                ? "Time changes apply to every day. Closed days stay closed."
                : `Copies ${sourceDay?.day ?? "the first day"}’s hours. Closed days stay closed.`}
            </Typography>
          </div>
        </div>
        <div className="divide-y divide-outline-variant">
          {service.days.map((day, index) => (
            <div
              key={day.day}
              className="grid gap-4 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] sm:items-start"
            >
              <div className="flex items-center gap-4 sm:pt-8">
                <Switch
                  id={`day-${index}`}
                  icons
                  checked={day.open}
                  onCheckedChange={(open) => {
                    changeDays((days) =>
                      days.map((entry, i) => (i === index ? { ...entry, open } : entry)),
                    );
                    feedback("selection");
                  }}
                />
                <Label htmlFor={`day-${index}`}>{day.day}</Label>
              </div>
              {day.open ? (
                <div className="grid grid-cols-2 gap-3">
                  {(["from", "to"] as const).map((key) => {
                    const field = `day-${index}-${key}`;
                    const id = `setup-${field}`;
                    const error = errors[field];
                    const label =
                      key === "from" ? "Opens" : day.to < day.from ? "Closes next day" : "Closes";
                    const title = `${day.day} ${key === "from" ? "opening" : "closing"} time`;
                    const time = day[key];
                    const valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
                    const hours = Number(time.slice(0, 2));
                    const minutes = time.slice(3);
                    const displayTime = valid
                      ? `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`
                      : "Set time";
                    return (
                      <AuthField key={key} id={id} label={label} error={error}>
                        <TimePickerModal
                          title={title}
                          value={valid ? { hours, minutes: Number(minutes) } : undefined}
                          trigger={
                            <Button
                              id={id}
                              variant="outlined"
                              aria-label={`${day.day} ${label.toLowerCase()}: ${displayTime}`}
                              aria-invalid={!!error}
                              aria-describedby={fieldDescription(id, error)}
                              onClick={() => feedback("tap")}
                            >
                              <Icon name="schedule" aria-hidden="true" />
                              {displayTime}
                            </Button>
                          }
                          onConfirm={({ hours, minutes }) => {
                            const next = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
                            if (next === time) return;
                            changeDays((days) =>
                              days.map((entry, i) =>
                                sameHours || i === index ? { ...entry, [key]: next } : entry,
                              ),
                            );
                            feedback("selection");
                          }}
                        />
                      </AuthField>
                    );
                  })}
                </div>
              ) : (
                <Typography variant="B2" tone="muted" className="sm:pt-8">
                  Closed
                </Typography>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ManualBillingSettings({
  value,
  update,
  errors,
  currency,
}: Props & { currency: string }) {
  const { feedback } = useHaptics();
  const billing = value.billing;
  const change = (patch: Partial<typeof billing>) =>
    update((current) => ({ ...current, billing: { ...current.billing, ...patch } }));
  const sample = value.menu.find((item) => item.details.available && item.details.visible);
  const bill = sample && currency ? previewBill(sample.price, currency, billing) : null;
  return (
    <div className="space-y-9">
      <section aria-labelledby="payment-title" className="space-y-5">
        <Typography as="h2" variant="S1" id="payment-title">
          Payment options
        </Typography>
        <div className="flex items-start gap-4 py-2">
          <Checkbox
            id="setup-payment"
            checked={billing.counter}
            aria-describedby={
              errors.payment ? "setup-payment-error setup-counter-help" : "setup-counter-help"
            }
            aria-invalid={!!errors.payment}
            onCheckedChange={(counter) => {
              change({ counter });
              feedback("selection");
            }}
          />
          <div className="space-y-1">
            <Label htmlFor="setup-payment">Pay at the counter</Label>
            <Typography id="setup-counter-help" variant="B2" tone="muted">
              The cashier confirms payment and closes the visit.
            </Typography>
          </div>
        </div>
        <Card variant={billing.online ? "filled" : "elevated"} size="lg">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e7efff]">
                  <Image src="/icons/razorpay.svg" alt="" width={24} height={24} />
                </div>
                <div className="min-w-0">
                  <Typography as="h3" variant="S2">
                    Razorpay
                  </Typography>
                  <Typography variant="B2" tone="muted">
                    Online payments
                  </Typography>
                </div>
              </div>
              <Badge variant="outline" id="setup-razorpay-status">
                Not connected
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-4">
              <Checkbox
                id="setup-online"
                checked={billing.online}
                aria-describedby="setup-razorpay-status"
                aria-controls={billing.online ? "setup-razorpay-credentials" : undefined}
                onCheckedChange={(online) => {
                  change({ online });
                  feedback("selection");
                }}
              />
              <Label htmlFor="setup-online">Plan to use Razorpay</Label>
            </div>
            {billing.online && (
              <fieldset
                id="setup-razorpay-credentials"
                disabled
                aria-describedby="setup-razorpay-help"
                className="min-w-0 border-t border-outline-variant pt-5"
              >
                <Typography as="legend" variant="S3" className="sr-only">
                  Razorpay credentials
                </Typography>
                <div className="grid gap-4 sm:grid-cols-2">
                  <OwnerField
                    id="setup-razorpay-key-id"
                    label="Key ID"
                    leftIcon={<Icon name="key" />}
                    placeholder="rzp_test_…"
                    value=""
                    disabled
                  />
                  <OwnerField
                    id="setup-razorpay-key-secret"
                    label="Key secret"
                    type="password"
                    leftIcon={<Icon name="lock" />}
                    placeholder="••••••••••••"
                    value=""
                    disabled
                  />
                </div>
                <Typography id="setup-razorpay-help" variant="B2" tone="muted" className="mt-4">
                  You can add keys when the Razorpay connection becomes available.
                </Typography>
              </fieldset>
            )}
          </CardContent>
        </Card>
        {errors.payment && (
          <Typography variant="B2" tone="error" id="setup-payment-error" role="alert">
            {errors.payment}
          </Typography>
        )}
      </section>
      <section aria-labelledby="tax-title" className="space-y-5">
        <Typography as="h2" variant="S1" id="tax-title">
          How do your prices handle tax?
        </Typography>
        <RadioGroup
          id="setup-taxMode"
          aria-labelledby="tax-title"
          value={billing.taxMode}
          aria-invalid={!!errors.taxMode}
          aria-describedby={errors.taxMode ? "setup-taxMode-error" : undefined}
          onValueChange={(taxMode) => {
            change({ taxMode: taxMode as typeof billing.taxMode });
            feedback("selection");
          }}
        >
          {[
            ["none", "No tax applies"],
            ["included", "Tax is included in menu prices"],
            ["added", "Add tax to menu prices"],
          ].map(([id, label]) => (
            <div key={id} className="flex items-center gap-4 py-1">
              <RadioGroupItem id={`tax-${id}`} value={id} />
              <Label htmlFor={`tax-${id}`}>{label}</Label>
            </div>
          ))}
        </RadioGroup>
        {errors.taxMode && (
          <Typography variant="B2" tone="error" id="setup-taxMode-error">
            {errors.taxMode}
          </Typography>
        )}
        {(billing.taxMode === "included" || billing.taxMode === "added") && (
          <div className="grid gap-5 sm:grid-cols-2">
            <OwnerField
              id="setup-taxName"
              label="Tax label"
              leftIcon={<Icon name="receipt_long" />}
              placeholder="GST"
              value={billing.taxName}
              maxLength={40}
              error={errors.taxName}
              onChange={(event) => change({ taxName: event.target.value })}
            />
            <OwnerField
              id="setup-taxRate"
              label="Tax rate (%)"
              leftIcon={<Icon name="receipt_long" />}
              placeholder="5"
              inputMode="decimal"
              value={billing.taxRate}
              maxLength={7}
              error={errors.taxRate}
              onChange={(event) => change({ taxRate: event.target.value })}
            />
          </div>
        )}
        <OwnerField
          id="setup-serviceCharge"
          label={`Fixed service charge (${currency || "menu currency"}, optional)`}
          variant="price"
          priceDisplay="decimal"
          placeholder="0"
          value={billing.serviceCharge}
          maxLength={16}
          error={errors.serviceCharge}
          hint="Applied once per bill. Leave blank if you do not charge one."
          onChange={(event) => change({ serviceCharge: event.target.value })}
          onPriceCommit={({ amount }) => {
            if (amount !== billing.serviceCharge) change({ serviceCharge: amount });
          }}
        />
      </section>
      <section
        className="rounded-3xl bg-surface-container-low p-6"
        aria-labelledby="bill-preview-title"
      >
        <Typography as="h2" variant="S1" id="bill-preview-title">
          Sample bill
        </Typography>
        {bill && sample ? (
          <>
            <Typography variant="B2" tone="muted" className="mt-2">
              One {sample.name}. Preview only.
            </Typography>
            <dl className="mt-6 space-y-4">
              {[
                ["Menu price", bill.subtotal],
                [
                  `${billing.taxName || "Tax"}${billing.taxMode === "included" ? " (included)" : ""}`,
                  bill.tax,
                ],
                ["Service charge", bill.charge],
                ["Total", bill.total],
              ].map(([label, amount]) => (
                <div key={label} className="flex flex-wrap justify-between gap-3">
                  <Typography as="dt" variant="B2">
                    {label}
                  </Typography>
                  <Typography as="dd" variant="B2">
                    <BusinessMoneyValue amount={amount as number} currency={currency} />
                  </Typography>
                </div>
              ))}
            </dl>
            <Typography variant="Caption" tone="muted" className="mt-5">
              This preview applies one tax to the menu subtotal and adds the fixed charge
              separately.
            </Typography>
          </>
        ) : (
          <Typography variant="B2" tone="muted" className="mt-3">
            Add an available menu item to see your sample bill.
          </Typography>
        )}
      </section>
    </div>
  );
}

export function ManualTeamSettings({ value, update, errors }: Props) {
  const { feedback } = useHaptics();
  const addPerson = (
    <Button
      variant="outlined"
      disabled={value.team.length >= 30}
      onClick={() => {
        update((current) => ({
          ...current,
          team: [...current.team, { id: crypto.randomUUID(), name: "", email: "", role: "floor" }],
        }));
        feedback("selection");
        requestAnimationFrame(() =>
          document.getElementById(`setup-member-${value.team.length}-name`)?.focus(),
        );
      }}
    >
      <Icon name="person_add" aria-hidden="true" />
      Add person
    </Button>
  );
  return (
    <div className="space-y-6">
      {value.team.length ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Typography as="h2" variant="S2">
            People added · <SetupValue value={value.team.length} />
          </Typography>
          {addPerson}
        </div>
      ) : (
        <section aria-labelledby="empty-team-title" className="space-y-5 py-6">
          <div className="flex items-start gap-4">
            <Icon name="group" aria-hidden="true" className="text-on-surface-variant" />
            <div>
              <Typography as="h2" variant="S2" id="empty-team-title">
                No team members yet
              </Typography>
              <Typography variant="B2" tone="muted" className="mt-2">
                Running things yourself? You can add people later.
              </Typography>
            </div>
          </div>
          {addPerson}
        </section>
      )}
      <div className="divide-y divide-outline-variant">
        {value.team.map((member, index) => (
          <fieldset key={member.id} className="grid gap-5 py-6">
            <legend className="sr-only">Team member {index + 1}</legend>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Typography variant="S2">{member.name || `Team member ${index + 1}`}</Typography>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove team member ${member.name || index + 1}`}
                onClick={() => {
                  update((current) => ({
                    ...current,
                    team: current.team.filter((entry) => entry.id !== member.id),
                  }));
                  feedback("selection");
                }}
              >
                <Icon name="delete" aria-hidden="true" />
              </Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              {(["name", "email"] as const).map((key) => (
                <OwnerField
                  key={key}
                  id={`setup-member-${index}-${key}`}
                  label={key === "name" ? "Full name" : "Email address"}
                  leftIcon={<Icon name={key === "name" ? "person" : "mail"} />}
                  type={key === "email" ? "email" : "text"}
                  placeholder={key === "name" ? "Alex Morgan" : "alex@example.com"}
                  value={member[key]}
                  maxLength={key === "name" ? 80 : 120}
                  error={errors[`member-${index}-${key}`]}
                  onChange={(event) =>
                    update((current) => ({
                      ...current,
                      team: current.team.map((entry) =>
                        entry.id === member.id ? { ...entry, [key]: event.target.value } : entry,
                      ),
                    }))
                  }
                />
              ))}
            </div>
            <AuthField id={`role-${member.id}`} label="Role">
              <Select
                value={member.role}
                onValueChange={(role) => {
                  if (!role) return;
                  update((current) => ({
                    ...current,
                    team: current.team.map((entry) =>
                      entry.id === member.id
                        ? { ...entry, role: role as typeof member.role }
                        : entry,
                    ),
                  }));
                  feedback("selection");
                }}
              >
                <SelectTrigger id={`role-${member.id}`} leadingIcon={<Icon name="group" />}>
                  <SelectValue placeholder="Choose a role">
                    {setupTeamRoles.find((role) => role.value === member.role)?.label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {setupTeamRoles.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </AuthField>
            <Typography variant="B2" tone="muted">
              {setupTeamRoles.find((role) => role.value === member.role)?.description} Adding a
              person saves their details; it doesn’t send an invitation.
            </Typography>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
