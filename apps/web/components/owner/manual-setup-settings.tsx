"use client";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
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

import type { ManualSetup } from "@/lib/manual-setup-preview";
import { previewBill } from "@/lib/manual-setup-preview";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { requestChoices, setupTeamRoles } from "@/data/static/manual-setup";

import { BusinessMoneyValue } from "./business-money-value";
import { OwnerField, SetupValue } from "./owner-setup-fields";

type Props = {
  value: ManualSetup;
  update: (change: (value: ManualSetup) => ManualSetup) => void;
  errors: Record<string, string>;
};
const timezones = ["UTC", ...Intl.supportedValuesOf("timeZone")];

export function ManualServiceSettings({ value, update, errors }: Props) {
  const { feedback } = useHaptics();
  const service = value.service;
  const change = (patch: Partial<typeof service>) =>
    update((current) => ({ ...current, service: { ...current.service, ...patch } }));
  return (
    <div className="space-y-8">
      <AuthField id="setup-timezone" label="Restaurant timezone" error={errors.timezone}>
        <Combobox
          items={timezones}
          value={service.timezone || null}
          onValueChange={(next) => {
            change({ timezone: next ?? "" });
            feedback("selection");
          }}
        >
          <ComboboxInput
            id="setup-timezone"
            placeholder="Asia/Calcutta"
            showClear
            aria-invalid={!!errors.timezone}
            aria-describedby={fieldDescription("setup-timezone", errors.timezone)}
          >
            <InputGroupAddon align="inline-start">
              <Icon name="schedule" />
            </InputGroupAddon>
          </ComboboxInput>
          <ComboboxContent>
            <ComboboxEmpty>No timezones found.</ComboboxEmpty>
            <ComboboxList>
              {(zone: string) => (
                <ComboboxItem key={zone} value={zone}>
                  {zone.replaceAll("_", " ")}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </AuthField>
      <section aria-labelledby="hours-title" className="space-y-4">
        <div>
          <h2 id="hours-title" className="text-title-large">
            Ordering hours
          </h2>
          <p className="mt-2 text-body-medium text-on-surface-variant">
            Guests can order during these hours. A closing time before opening means the next day.
          </p>
        </div>
        {errors.hours && (
          <p id="setup-hours" role="alert" className="text-body-medium text-error">
            {errors.hours}
          </p>
        )}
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
                    change({
                      days: service.days.map((entry, i) =>
                        i === index ? { ...entry, open } : entry,
                      ),
                    });
                    feedback("selection");
                  }}
                />
                <Label htmlFor={`day-${index}`}>{day.day}</Label>
              </div>
              {day.open ? (
                <div className="grid grid-cols-2 gap-3">
                  {(["from", "to"] as const).map((key) => (
                    <OwnerField
                      key={key}
                      id={`setup-day-${index}-${key}`}
                      label={`${key === "from" ? "Opens" : "Closes"}${key === "to" && day.to < day.from ? " next day" : ""}`}
                      type="time"
                      leftIcon={<Icon name="schedule" />}
                      value={day[key]}
                      error={errors[`day-${index}-${key}`]}
                      onChange={(event) =>
                        change({
                          days: service.days.map((entry, i) =>
                            i === index ? { ...entry, [key]: event.target.value } : entry,
                          ),
                        })
                      }
                    />
                  ))}
                </div>
              ) : (
                <p className="text-body-medium text-on-surface-variant sm:pt-8">Closed</p>
              )}
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="requests-title" className="space-y-5">
        <div>
          <h2 id="requests-title" className="text-title-large">
            Guest service requests
          </h2>
          <p className="mt-2 text-body-medium text-on-surface-variant">
            Choose what guests can request from their table.
          </p>
        </div>
        {requestChoices.map((request) => (
          <div key={request.id} className="flex items-center gap-4 py-1">
            <Checkbox
              id={`request-${request.id}`}
              checked={service.requests.includes(request.id as (typeof service.requests)[number])}
              onCheckedChange={(checked) => {
                change({
                  requests: checked
                    ? [...service.requests, request.id as (typeof service.requests)[number]]
                    : service.requests.filter((entry) => entry !== request.id),
                });
                feedback("selection");
              }}
            />
            <Label htmlFor={`request-${request.id}`}>{request.label}</Label>
          </div>
        ))}
        <p className="text-body-medium text-on-surface-variant">
          Food orders go to the kitchen for acceptance. Service requests go to floor staff; bill
          settlement stays with the cashier.
        </p>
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
        <h2 id="payment-title" className="text-title-large">
          Payment options
        </h2>
        {(["counter", "online"] as const).map((key) => (
          <div key={key} className="flex items-start gap-4">
            <Checkbox
              id={`setup-${key}`}
              checked={billing[key]}
              onCheckedChange={(checked) => {
                change({ [key]: checked });
                feedback("selection");
              }}
            />
            <div>
              <Label htmlFor={`setup-${key}`}>
                {key === "counter" ? "Pay at the counter" : "Online payment"}
              </Label>
              <p className="mt-2 text-body-medium text-on-surface-variant">
                {key === "counter"
                  ? "The cashier confirms payment and closes the visit."
                  : "Plan this option now. A connected payment provider is required before guests can use it."}
              </p>
            </div>
          </div>
        ))}
        {errors.payment && (
          <p id="setup-payment" role="alert" className="text-body-medium text-error">
            {errors.payment}
          </p>
        )}
        {billing.online && (
          <p
            role="status"
            className="rounded-2xl bg-tertiary-container p-5 text-body-medium text-on-tertiary-container"
          >
            Payment provider not connected. Online payments cannot be activated in this preview.
          </p>
        )}
      </section>
      <section aria-labelledby="tax-title" className="space-y-5">
        <h2 id="tax-title" className="text-title-large">
          How do your prices handle tax?
        </h2>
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
          <p id="setup-taxMode-error" className="text-body-medium text-error">
            {errors.taxMode}
          </p>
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
        <h2 id="bill-preview-title" className="text-title-large">
          Sample bill
        </h2>
        {bill && sample ? (
          <>
            <p className="mt-2 text-body-medium text-on-surface-variant">
              One {sample.name}. Preview only.
            </p>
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
                  <dt className="text-body-medium">{label}</dt>
                  <dd className="text-body-medium">
                    <BusinessMoneyValue amount={amount as number} currency={currency} />
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-body-small text-on-surface-variant">
              This preview applies one tax to the menu subtotal and adds the fixed charge
              separately.
            </p>
          </>
        ) : (
          <p className="mt-3 text-body-medium text-on-surface-variant">
            Add an available menu item to see your sample bill.
          </p>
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
          <h2 className="text-title-medium">
            People added · <SetupValue value={value.team.length} />
          </h2>
          {addPerson}
        </div>
      ) : (
        <section aria-labelledby="empty-team-title" className="space-y-5 py-6">
          <div className="flex items-start gap-4">
            <Icon name="group" aria-hidden="true" className="text-on-surface-variant" />
            <div>
              <h2 id="empty-team-title" className="text-title-medium">
                No team members yet
              </h2>
              <p className="mt-2 text-body-medium text-on-surface-variant">
                Running things yourself? You can add people later.
              </p>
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
              <p className="text-title-medium">{member.name || `Team member ${index + 1}`}</p>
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
            <p className="text-body-medium text-on-surface-variant">
              {setupTeamRoles.find((role) => role.value === member.role)?.description} Adding a
              person saves their details; it doesn’t send an invitation.
            </p>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
