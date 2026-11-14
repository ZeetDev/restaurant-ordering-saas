"use client";

import { useState } from "react";

import {
  IconCheck,
  IconDeviceDesktop,
  IconLock,
  IconLogout,
  IconPrinter,
  IconShieldCheck,
} from "@tabler/icons-react";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/m3e/alert-dialog";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Input } from "@workspace/ui/components/m3e/input";
import { Switch } from "@workspace/ui/components/m3e/switch";

import { cashierCollectionTotals } from "@/lib/cashier-history";

import { cashierStationPreview } from "@/data/static/cashier";
import {
  cashierAlertSamples,
  cashierDevices,
  cashierPreferenceGroups,
  type CashierPreferences,
} from "@/data/static/cashier-settings";

import { CashierPreviewNotice, CashierSelect } from "./cashier-controls";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";
import styles from "./cashier-workspace.module.css";

export function CashierSettings() {
  const preview = useCashierPreview();
  // Keep only explicit edits locally so restored/synced preferences remain the baseline.
  const [changes, setChanges] = useState<Partial<CashierPreferences>>({});
  const draft = { ...preview.preferences, ...changes };
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [deviceResults, setDeviceResults] = useState<Record<string, "passed" | "failed">>({});
  const [testFails, setTestFails] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [handover, setHandover] = useState(false);
  const [alertSample, setAlertSample] = useState<string | null>(null);
  const pending = preview.history.filter((row) => row.status === "Pending").length;
  const collections = cashierCollectionTotals(
    preview.history.filter((row) => row.cashier === "Amit Sharma" && row.date === "2026-10-18"),
  );
  const dirty = JSON.stringify(draft) !== JSON.stringify(preview.preferences);
  function update(patch: Partial<typeof draft>) {
    setChanges((previous) =>
      Object.fromEntries(
        Object.entries({ ...previous, ...patch }).filter(
          ([key, value]) => value !== preview.preferences[key as keyof CashierPreferences],
        ),
      ),
    );
    setSaved(false);
    setError("");
  }
  function preferenceRows(
    items: readonly (typeof cashierPreferenceGroups)[keyof typeof cashierPreferenceGroups][number][],
  ) {
    return items.map((item) => (
      <label key={item.key} className={styles.settingRow}>
        <span>
          <span className="block text-sm font-semibold">{item.label}</span>
          <span className="mt-1 block text-sm/6 text-muted-foreground">{item.description}</span>
        </span>
        <Switch
          checked={draft[item.key]}
          onCheckedChange={(value) => update({ [item.key]: value })}
        ></Switch>
      </label>
    ));
  }
  return (
    <div className="mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      <CashierPreviewNotice />
      <div className={styles.settings}>
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.receiptFooter.trim().length > 120) {
              setError("Keep the receipt footer to 120 characters.");
              return;
            }
            const preferences = { ...draft, receiptFooter: draft.receiptFooter.trim() };
            preview.savePreferences(preferences);
            setChanges({});
            setSaved(true);
            setError("");
          }}
        >
          <section className={styles.section} aria-labelledby="payment-settings-heading">
            <h2 id="payment-settings-heading" className="text-title-large font-bold">
              Payment & station preferences
            </h2>
            <div className="mt-3 divide-y divide-border">
              {preferenceRows(cashierPreferenceGroups.payment)}
              <label className={styles.settingRow}>
                <span>
                  <span className="block text-sm font-semibold">Auto-lock when idle</span>
                  <span className="mt-1 block text-sm/6 text-muted-foreground">
                    Lock the preview station after 5 minutes without activity. Payment details and
                    unsaved work are preserved.
                  </span>
                </span>
                <Switch
                  checked={draft.autoLockWhenIdle}
                  onCheckedChange={(value) => update({ autoLockWhenIdle: value })}
                ></Switch>
              </label>
            </div>
            <NativeM3Alert variant={"default"} role={"status"}>
              {<IconShieldCheck className="size-4" />}
              <NativeM3AlertDescription>
                Payment confirmation and a note for Other payments are always required. Selecting a
                bill request opens its settlement directly.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          </section>
          <section className={styles.section} aria-labelledby="receipt-settings-heading">
            <div className="flex items-center gap-3">
              <IconPrinter className="size-5 text-primary" aria-hidden="true" />
              <h2 id="receipt-settings-heading" className="text-title-large font-bold">
                Receipt preferences
              </h2>
            </div>
            <p className="mt-2 text-sm/6 text-muted-foreground">
              Preferences apply to {cashierStationPreview.counterName},{" "}
              {cashierStationPreview.outletName}.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <CashierSelect
                label="Paper width"
                value={draft.paperWidth}
                onChange={(value) => update({ paperWidth: value })}
                options={[
                  { value: "80 mm", label: "80 mm thermal" },
                  { value: "58 mm", label: "58 mm thermal" },
                ]}
              />
              <CashierSelect
                label="Receipt copies"
                value={draft.receiptCopies}
                onChange={(value) => update({ receiptCopies: value })}
                options={[
                  { value: "1", label: "1 copy" },
                  { value: "2", label: "2 copies" },
                ]}
              />
              <label className="grid gap-2 text-sm font-semibold sm:col-span-2">
                Receipt footer
                <Input
                  value={draft.receiptFooter}
                  maxLength={120}
                  onChange={(event) => update({ receiptFooter: event.target.value })}
                  placeholder="Message at the bottom of receipts"
                  aria-describedby="receipt-footer-help"
                ></Input>
                <span
                  id="receipt-footer-help"
                  className="text-xs font-normal text-muted-foreground"
                >
                  Up to 120 characters. Included in downloaded preview receipts.
                </span>
              </label>
            </div>
            <div className="mt-4 divide-y divide-border">
              {preferenceRows(cashierPreferenceGroups.receipt)}
            </div>
          </section>
          <section className={styles.section} aria-labelledby="alerts-settings-heading">
            <h2 id="alerts-settings-heading" className="text-title-large font-bold">
              Activity alerts
            </h2>
            <div className="mt-3 divide-y divide-border">
              {preferenceRows(cashierPreferenceGroups.alerts)}
            </div>
            <p className="mt-2 text-xs/6 text-muted-foreground">
              New markers and mandatory payment checks always remain enabled. This preview does not
              generate live arrivals or play notification sounds.
            </p>
            <Button
              onClick={() => {
                const enabled = cashierAlertSamples
                  .filter((sample) => preview.preferences[sample.key])
                  .map((sample) => sample.label);
                setAlertSample(
                  `${preview.preferences.desktopAlerts ? `Banner categories: ${enabled.length ? enabled.join(", ") : "all off"}.` : "Station banners are off."} Bill request sound preference: ${preview.preferences.soundAlerts ? "on" : "off"}. This is a sample of saved settings; no alert or New activity was created.`,
                );
              }}
              variant={"outline"}
            >
              Preview saved alert settings
            </Button>
            {alertSample && (
              <p role="status" className="mt-3 text-sm/6 text-muted-foreground">
                {alertSample}
              </p>
            )}
          </section>
          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background p-4">
            <div className="text-sm" role="status">
              {saved && !dirty ? (
                <span className="flex items-center gap-2 text-on-secondary-container">
                  <IconCheck className="size-4" aria-hidden="true" />
                  Preferences saved for this preview session
                </span>
              ) : dirty ? (
                "You have unsaved preferences"
              ) : (
                "Preferences are up to date"
              )}
            </div>
            <div className="flex gap-2">
              <Button
                disabled={!dirty}
                onClick={() => {
                  setChanges({});
                  setSaved(false);
                  setError("");
                }}
                variant={"outline"}
              >
                Discard
              </Button>
              <Button type="submit" disabled={!dirty}>
                Save preferences
              </Button>
            </div>
            {error && (
              <p className="basis-full text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>
        </form>
        <div className="space-y-6">
          <section className={styles.section} aria-labelledby="devices-heading">
            <div className="flex items-center gap-3">
              <IconDeviceDesktop className="size-5 text-primary" aria-hidden="true" />
              <h2 id="devices-heading" className="text-title-large font-bold">
                Station devices
              </h2>
            </div>
            <p className="mt-2 text-sm/6 text-muted-foreground">
              Device checks are simulated. No printer or cash drawer command is sent.
            </p>
            <ul className="mt-4 divide-y divide-border">
              {cashierDevices.map((device) => (
                <li key={device.id} className="space-y-3 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{device.name}</h3>
                    <Badge
                      variant={((value: string) =>
                        value === "success" ||
                        value === "info" ||
                        value === "vegetarian" ||
                        value === "mild"
                          ? "secondary"
                          : value === "warning" || value === "medium"
                            ? "tertiary"
                            : value === "hot" || value === "nonVegetarian"
                              ? "destructive"
                              : value === "neutral"
                                ? "outline"
                                : "default")(
                        deviceResults[device.id] === "failed" ? "destructive" : "neutral",
                      )}
                    >
                      {deviceResults[device.id] === "failed"
                        ? "Preview test failed"
                        : "Demo device"}
                    </Badge>
                  </div>
                  <p className="text-xs/6 text-muted-foreground">{device.detail}</p>
                  <Button
                    onClick={() =>
                      setDeviceResults((current) => ({
                        ...current,
                        [device.id]: testFails ? "failed" : "passed",
                      }))
                    }
                    variant={"outline"}
                  >
                    {deviceResults[device.id] === "failed" ? "Retry preview test" : device.action}
                  </Button>
                  {deviceResults[device.id] && (
                    <p
                      role="status"
                      className={`text-sm/6 ${deviceResults[device.id] === "failed" ? "text-destructive" : "text-on-secondary-container"}`}
                    >
                      {deviceResults[device.id] === "failed"
                        ? "Preview: device unavailable. Check power and the connection, then retry. Payments and receipts are preserved."
                        : `Preview: ${device.id === "printer" ? `${preview.preferences.receiptCopies} sample receipt(s), ${preview.preferences.paperWidth}` : "connection check"} passed. No physical device was used.`}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section className={styles.section} aria-labelledby="shift-heading">
            <h2 id="shift-heading" className="text-title-large font-bold">
              Security & shift
            </h2>
            <p className="mt-2 text-sm/6 text-muted-foreground">
              {cashierStationPreview.cashierName} · {cashierStationPreview.counterName}
              <br />
              Sample shift started at {cashierStationPreview.shiftStarted}
            </p>
            <dl className="my-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt>Your gross receipts today</dt>
                <dd className="font-semibold">
                  <CashierValue value={collections.gross} money />
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Visits awaiting closure</dt>
                <dd>
                  <CashierValue value={preview.billCount} />
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Waiting counter tokens</dt>
                <dd>
                  <CashierValue value={preview.tokenCount} />
                </dd>
              </div>
            </dl>
            <NativeM3Alert variant={"default"} role={"status"}>
              {<IconShieldCheck className="size-4" />}
              <NativeM3AlertDescription>
                Payment verification and separate visit-closure confirmation cannot be disabled.
                Refunds and corrections require an authorized manager; this preview cannot perform
                them.
              </NativeM3AlertDescription>
            </NativeM3Alert>
            <div className="mt-5 grid gap-3">
              <Button onClick={() => preview.setSession("locked")} variant={"outline"}>
                <IconLock aria-hidden="true" />
                Lock preview station
              </Button>
              <Button
                disabled={pending > 0}
                onClick={() => {
                  setHandover(false);
                  setConfirmEnd(true);
                }}
                variant={"outline"}
              >
                <IconLogout aria-hidden="true" />
                End preview shift
              </Button>
            </div>
            {pending > 0 && (
              <p className="mt-3 text-sm/6 text-on-tertiary-container">
                Resolve <CashierValue value={pending} /> uncertain payment(s) before ending this
                shift.
              </p>
            )}
          </section>
        </div>
      </div>
      <AlertDialog open={confirmEnd && preview.session === "active"} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End this preview shift?</AlertDialogTitle>
            <AlertDialogDescription>
              There are {preview.billCount} visits awaiting closure and {preview.tokenCount} waiting
              tokens. Ending the shift does not settle bills, clear work, or close visits.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <Checkbox
              checked={handover}
              onCheckedChange={(value) => setHandover(!!value)}
            ></Checkbox>
            <span>I have handed outstanding work to the next cashier.</span>
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep shift open</AlertDialogCancel>
            <AlertDialogAction
              disabled={!handover || pending > 0}
              onClick={() => {
                setConfirmEnd(false);
                preview.setSession("ended");
              }}
            >
              Confirm end of preview shift
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <details className="border-t border-border pt-3 text-sm text-muted-foreground">
        <summary className="min-h-11 cursor-pointer py-3">Design preview controls</summary>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <Checkbox
            checked={testFails}
            onCheckedChange={(value) => setTestFails(!!value)}
          ></Checkbox>
          Fail the next device test
        </label>
        <Button
          disabled={!preview.preferences.autoLockWhenIdle}
          onClick={() => preview.setSession("locked")}
          variant={"outline"}
        >
          Preview 5 minutes of inactivity
        </Button>
      </details>
    </div>
  );
}

export function CashierSessionScreen() {
  const { session, setSession, billCount, tokenCount } = useCashierPreview();
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-5">
      <section
        role="region"
        aria-label="Cashier station unavailable"
        className="w-full max-w-lg rounded-md border border-border bg-card p-6 text-center sm:p-8"
      >
        <IconLock className="mx-auto size-10 text-primary" aria-hidden="true" />
        <h1 className="mt-6 text-headline-small font-bold">
          {session === "locked" ? "Preview station locked" : "Preview shift ended"}
        </h1>
        <p className="mt-3 text-sm/6 text-muted-foreground">
          {session === "locked"
            ? "This is a visual preview of the lock screen. Live stations will require staff authentication to unlock."
            : "The sample shift has ended. Outstanding work and recorded preview payments are preserved."}
        </p>
        <p className="mt-5 text-sm">
          <CashierValue value={billCount} /> visits awaiting closure ·{" "}
          <CashierValue value={tokenCount} /> waiting tokens
        </p>
        <Button autoFocus onClick={() => setSession("active")}>
          {session === "locked" ? "Unlock preview station" : "Resume preview shift"}
        </Button>
        <p className="mt-4 text-xs/6 text-muted-foreground">
          Design preview only · No real staff session was changed.
        </p>
      </section>
    </main>
  );
}
