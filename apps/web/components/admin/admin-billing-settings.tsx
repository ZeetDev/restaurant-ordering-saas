"use client";

import { useRef, useState } from "react";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";

import { previewBillingTotal, validateBillingSettings } from "@/lib/admin-records";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import {
  type AdminBillingSettings,
  adminBillSafetyRules,
  adminGuestMethodLabels,
} from "@/data/static/admin-records";

import { AdminActivityBadge } from "./admin-activity";
import { AdminConfirm } from "./admin-confirm";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminRecordsLoading } from "./admin-record-controls";
import { AdminPanelHeading, AdminRule, AdminSelect, AdminValue } from "./admin-ui";

export function AdminBillingSettingsScreen() {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const { billingEdit, setBillingEdit, setFeedback } = useAdminEdits();
  const saved = state.billingDraft;
  const settings = billingEdit?.settings ?? saved.settings;
  const revision = billingEdit?.revision ?? saved.revision;
  const stale = revision !== saved.revision;
  const form = useRef<HTMLFormElement>(null);
  const [subtotal, setSubtotal] = useState("800");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof validateBillingSettings>>({});
  const [confirm, setConfirm] = useState<"save" | "reload" | null>(null);
  const calculation = previewBillingTotal(settings, subtotal.trim() ? Number(subtotal) : NaN);
  useActivityOpened(ready ? ["config:billing"] : [], `billing-settings:${ready}`);
  function update(patch: Partial<AdminBillingSettings>) {
    setBillingEdit({ settings: { ...settings, ...patch }, revision });
    setErrors({});
    setError("");
  }
  function submit() {
    const next = validateBillingSettings(settings);
    setErrors(next);
    setError("");
    if (Object.keys(next).length) {
      form.current?.querySelector<HTMLElement>(`[id="billing-${Object.keys(next)[0]}"]`)?.focus();
      return;
    }
    setConfirm("save");
  }
  if (!ready) return <AdminRecordsLoading />;
  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button nativeButton={false} render={<Link href="/admin/payments" />} variant={"ghost"}>
          <Icon name="arrow_back" aria-hidden="true" />
          Back to payments
        </Button>
        <AdminActivityBadge ids={["config:billing"]} interactive />
      </div>
      <NativeM3Alert variant={"info"} role={"status"}>
        {<Icon name="info" className="size-5" />}
        <NativeM3AlertTitle>{"Shared preview billing"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Save payment choices and charges for future preview checkouts. Existing orders and
          receipts keep their saved amounts; active visits retain their guest payment choices.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {error && (
        <NativeM3Alert variant={"destructive"} role={"alert"}>
          <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {stale && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"A newer settings draft was saved"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Your edits are preserved. Review the latest saved draft before saving again.
            <div className="mt-3">
              <Button onClick={() => setConfirm("reload")} variant={"outline"}>
                Load latest saved draft
              </Button>
            </div>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Payment & bill settings"
              description="Main Outlet · Browser-local preview"
            >
              <Badge variant={"outline"}>
                {billingEdit ? "Unsaved changes" : "Saved preview settings"}
              </Badge>
            </AdminPanelHeading>
            <form
              ref={form}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
              className="grid gap-6"
            >
              {!!Object.keys(errors).length && (
                <NativeM3Alert variant={"destructive"} role={"alert"}>
                  <NativeM3AlertTitle>{"Review the highlighted settings"}</NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    {Object.values(errors).join(" ")}
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              <fieldset
                id="billing-guestMethods"
                tabIndex={-1}
                className="min-w-0 border-b border-border pb-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-describedby={errors.guestMethods ? "guest-methods-error" : undefined}
              >
                <legend className="text-title-large font-bold">Guest payment choices</legend>
                <p className="mt-2 text-body-medium text-muted-foreground">
                  Choose the options to review for a future checkout setup.
                </p>
                <div className="mt-3 divide-y divide-border">
                  {Object.entries(adminGuestMethodLabels).map(([key, label]) => (
                    <AdminRule
                      key={key}
                      label={label}
                      description={
                        key === "later"
                          ? "Accepted orders join the table bill for settlement after the meal."
                          : key === "counter"
                            ? "A token waits for Cashier payment confirmation before creating an order."
                            : "Online payments need a configured provider and authoritative confirmation."
                      }
                      checked={settings.guestMethods[key as keyof typeof settings.guestMethods]}
                      disabled={key === "upi"}
                      onChange={(checked) =>
                        update({ guestMethods: { ...settings.guestMethods, [key]: checked } })
                      }
                    />
                  ))}
                </div>
                {errors.guestMethods && (
                  <p
                    id="guest-methods-error"
                    className="mt-2 text-body-medium text-on-error-container"
                  >
                    {errors.guestMethods}
                  </p>
                )}
              </fieldset>
              <fieldset
                id="billing-cashierMethods"
                tabIndex={-1}
                className="min-w-0 border-b border-border pb-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-describedby={errors.cashierMethods ? "cashier-methods-error" : undefined}
              >
                <legend className="text-title-large font-bold">Manual payment methods</legend>
                <p className="mt-2 text-body-medium text-muted-foreground">
                  Cashier confirms receipt of funds. References and method notes are optional;
                  verify the amount and receipt of funds for every payment.
                </p>
                <div className="mt-3 divide-y divide-border">
                  {(["Cash", "UPI", "Other"] as const).map((method) => (
                    <AdminRule
                      key={method}
                      label={method}
                      description={
                        method === "Cash"
                          ? "Count cash received before recording payment."
                          : method === "UPI"
                            ? "Verify receipt of funds; add a reference if available."
                            : "Record the verified method and supporting note."
                      }
                      checked={settings.cashierMethods[method]}
                      onChange={(checked) =>
                        update({
                          cashierMethods: { ...settings.cashierMethods, [method]: checked },
                        })
                      }
                    />
                  ))}
                </div>
                {errors.cashierMethods && (
                  <p
                    id="cashier-methods-error"
                    className="mt-2 text-body-medium text-on-error-container"
                  >
                    {errors.cashierMethods}
                  </p>
                )}
              </fieldset>
              <section
                className="border-b border-border pb-5"
                aria-labelledby="billing-calculation-title"
              >
                <h3 id="billing-calculation-title" className="text-title-large font-bold">
                  Sample bill calculation
                </h3>
                <p className="mt-2 text-body-medium text-muted-foreground">
                  Choose a flat or percentage charge and tax percentage for new preview checkouts.
                </p>
                <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2">
                  <label className="grid min-w-0 gap-2 text-label-large font-semibold">
                    {settings.chargeMode === "percent"
                      ? "Service charge · %"
                      : "Service charge · INR"}
                    <Input
                      id="billing-serviceFee"
                      type="number"
                      min={0}
                      max={1000}
                      step={1}
                      inputMode="numeric"
                      value={settings.serviceFee}
                      onChange={(event) => update({ serviceFee: event.target.value })}
                      aria-invalid={!!errors.serviceFee}
                      aria-describedby={errors.serviceFee ? "billing-fee-error" : undefined}
                    ></Input>
                    {errors.serviceFee && (
                      <span
                        id="billing-fee-error"
                        className="text-body-small text-on-error-container"
                      >
                        {errors.serviceFee}
                      </span>
                    )}
                  </label>
                  <label className="grid min-w-0 gap-2 text-label-large font-semibold">
                    Sample tax · %
                    <Input
                      id="billing-taxPercent"
                      type="number"
                      min={0}
                      max={30}
                      step="0.01"
                      inputMode="decimal"
                      value={settings.taxPercent}
                      onChange={(event) => update({ taxPercent: event.target.value })}
                      aria-invalid={!!errors.taxPercent}
                      aria-describedby={errors.taxPercent ? "billing-tax-error" : undefined}
                    ></Input>
                    {errors.taxPercent && (
                      <span
                        id="billing-tax-error"
                        className="text-body-small text-on-error-container"
                      >
                        {errors.taxPercent}
                      </span>
                    )}
                  </label>
                </div>
              </section>
              <section className="grid gap-4" aria-label="Payment labels and charge calculation">
                {(
                  [
                    ["upiLabel", "UPI display label"],
                    ["chargeLabel", "Charge label"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="grid gap-2 text-label-large font-semibold">
                    {label}
                    <Input
                      id={`billing-${key}`}
                      value={settings[key]}
                      maxLength={60}
                      aria-invalid={!!errors[key]}
                      onChange={(event) => update({ [key]: event.target.value })}
                    ></Input>
                    {errors[key] && (
                      <span className="text-body-small text-destructive">{errors[key]}</span>
                    )}
                  </label>
                ))}
                <AdminSelect
                  label="Charge calculation"
                  value={settings.chargeMode}
                  options={[
                    { value: "flat", label: "Flat amount · INR" },
                    { value: "percent", label: "Percentage of items" },
                  ]}
                  onChange={(chargeMode) =>
                    update({ chargeMode: chargeMode as "flat" | "percent" })
                  }
                />
                <AdminRule
                  label="Round total to the nearest rupee"
                  description="The round-off difference is shown separately on new checkouts."
                  checked={settings.roundOff}
                  onChange={(roundOff) => update({ roundOff })}
                />
              </section>
              <section aria-labelledby="billing-receipt-title">
                <h3 id="billing-receipt-title" className="text-title-large font-bold">
                  Receipt layout draft
                </h3>
                <label className="mt-4 grid gap-2 text-label-large font-semibold">
                  Footer text
                  <Input
                    id="billing-receiptFooter"
                    maxLength={120}
                    value={settings.receiptFooter}
                    onChange={(event) => update({ receiptFooter: event.target.value })}
                    aria-invalid={!!errors.receiptFooter}
                  ></Input>
                </label>
                <AdminRule
                  label="Include preparation notes"
                  description="Show the sample order note in this draft’s bill preview."
                  checked={settings.showItemNotes}
                  onChange={(showItemNotes) => update({ showItemNotes })}
                />
                <p className="text-body-small text-muted-foreground">
                  Saving updates Cashier’s receipt footer and note preference. No receipt is printed
                  or payment recorded.
                </p>
              </section>
              <div className="flex flex-wrap gap-3 border-t border-border pt-5">
                <Button type="submit" disabled={stale}>
                  Save settings
                </Button>
                {billingEdit && (
                  <Button type="button" onClick={() => setConfirm("reload")} variant={"outline"}>
                    Discard unsaved changes
                  </Button>
                )}
              </div>
            </form>
          </NativeM3CardContent>
        </NativeM3Card>
        <div className="grid min-w-0 gap-6">
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Bill preview"
                description="Saved settings apply to new checkouts; this is an editable sample."
              />
              <label className="grid gap-2 text-label-large font-semibold">
                Sample subtotal · INR
                <Input
                  type="number"
                  min={0}
                  max={1000000}
                  step={1}
                  inputMode="numeric"
                  value={subtotal}
                  onChange={(event) => setSubtotal(event.target.value)}
                  aria-invalid={!calculation || undefined}
                  aria-describedby="billing-sample-help"
                ></Input>
              </label>
              <p id="billing-sample-help" className="mt-2 text-body-small text-muted-foreground">
                Enter a whole-rupee subtotal from 0–10,00,000. Charges retain paise unless round off
                is enabled. Charges apply only to a nonzero subtotal.
              </p>
              {calculation ? (
                <>
                  <dl className="mt-5 grid gap-4">
                    {[
                      ["Item subtotal", calculation.subtotal],
                      [settings.chargeLabel, calculation.serviceFee],
                      ["Sample tax", calculation.taxes],
                      ["Round off", calculation.roundOff],
                      ["Total", calculation.total],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className={`flex flex-wrap justify-between gap-3 ${label === "Total" ? "border-t border-border pt-4 text-title-large font-bold" : "text-body-medium"}`}
                      >
                        <dt>{label}</dt>
                        <dd>
                          <AdminValue value={Number(value)} money />
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {settings.showItemNotes && (
                    <p className="mt-5 text-body-medium text-muted-foreground">
                      Sample note: Less spicy; chutney on the side.
                    </p>
                  )}
                  <p className="mt-5 text-center text-body-medium wrap-anywhere whitespace-pre-wrap">
                    {settings.receiptFooter}
                  </p>
                </>
              ) : (
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  <NativeM3AlertDescription>
                    Enter valid settings and a sample subtotal to calculate this draft.
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              <p className="mt-5 text-body-small text-muted-foreground">
                Design preview · Not a payment or tax receipt
              </p>
            </NativeM3CardContent>
          </NativeM3Card>
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Payment & visit safeguards"
                description="These workflow rules remain required."
              />
              <ul className="grid gap-4">
                {adminBillSafetyRules.map((rule) => (
                  <li key={rule} className="flex gap-3 text-body-medium">
                    <Icon
                      name="check"
                      aria-hidden="true"
                      className="size-5 shrink-0 text-on-secondary-container"
                    />
                    {rule}
                  </li>
                ))}
              </ul>
              <Button
                nativeButton={false}
                render={<Link href="/cashier/settings" />}
                variant={"outline"}
              >
                Open Cashier receipt preferences
              </Button>
            </NativeM3CardContent>
          </NativeM3Card>
        </div>
      </div>
      <AdminConfirm
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm === "reload" ? "Discard unsaved settings?" : "Apply these billing settings?"}
        description={
          confirm === "reload"
            ? "Replace this unsaved form with the latest saved review draft. Existing bills and payments are unaffected."
            : "Apply payment choices and charges to new preview checkouts. Recorded amounts and active-visit guest payment choices are preserved."
        }
        action={confirm === "reload" ? "Discard and load latest" : "Apply settings"}
        onConfirm={() => {
          if (confirm === "reload") {
            setBillingEdit(null);
            setErrors({});
            setError("");
            setConfirm(null);
            return;
          }
          try {
            restaurantPreview.dispatch({
              type: "adminBillingDraft",
              settings,
              expectedRevision: revision,
            });
            acknowledge(["config:billing"]);
            setBillingEdit(null);
            setFeedback(
              "Billing settings applied to new preview checkouts and Cashier receipt preferences.",
            );
            setError("");
          } catch (cause) {
            setError(
              cause instanceof Error ? cause.message : "Unable to save. Your draft is preserved.",
            );
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}
