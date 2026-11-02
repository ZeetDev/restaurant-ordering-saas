"use client";

import { useEffect, useState } from "react";

import {
  IconCashBanknote,
  IconChecks,
  IconClockHour3,
  IconDownload,
  IconLock,
  IconReceipt,
  IconShieldCheck,
  IconWifiOff,
} from "@tabler/icons-react";
import { useActivity } from "@workspace/ui/components/activity";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/radio-group";

import {
  cashierBalance,
  type CashierPaymentDraft,
  emptyCashierPaymentDraft,
  validateCashierPayment,
} from "@/lib/cashier-bills";

import {
  type CashierPaymentMethod,
  cashierPaymentMethods,
  type CashierRequestedBill,
} from "@/data/static/cashier-bill-requests";
import { cashierMoney, cashierRecordTotal } from "@/data/static/cashier-dashboard";

import { CashierActivityBadge } from "./cashier-activity";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";

export function CashierBillSettlement({
  bill,
  offlinePreview,
  outcome,
}: {
  bill: CashierRequestedBill;
  offlinePreview: boolean;
  outcome: "recorded" | "pending" | "failed";
}) {
  const preview = useCashierPreview();
  const { acknowledge } = useActivity();
  const [connected, setConnected] = useState(true);
  const [confirmation, setConfirmation] = useState<"payment" | "close" | null>(null);
  const [error, setError] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const settlement = preview.settlements[bill.id] ?? { status: "unpaid" as const };
  const draft = preview.drafts[bill.id] ?? emptyCashierPaymentDraft;
  const due = cashierBalance(bill);
  const paid = settlement.status === "paid" || settlement.status === "closed";
  const closed = settlement.status === "closed";
  const online = connected && !offlinePreview;
  const update = (patch: Partial<CashierPaymentDraft>) => {
    preview.setDraft(bill.id, { ...draft, ...patch });
    setError("");
  };

  useEffect(() => {
    const sync = () => setConnected(navigator.onLine);
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  function downloadReceipt() {
    if (!settlement.payment || !paid) return;
    try {
      const text = [
        "SPICE GARDEN · DESIGN PREVIEW RECEIPT",
        "Not a payment or tax receipt",
        settlement.payment.id,
        `Table ${bill.table} · ${bill.visit}`,
        ...bill.items.map(
          (item) => `${item.name} x ${item.quantity}: ${cashierMoney(item.amount)}`,
        ),
        `Taxes & charges: ${cashierMoney(bill.charges)}`,
        `Total: ${cashierMoney(cashierRecordTotal(bill))}`,
        `Previously paid: ${cashierMoney(bill.previousPaid)}`,
        `Recorded: ${cashierMoney(settlement.payment.amount)} · ${settlement.payment.method}`,
        `Reference: ${settlement.payment.reference || "—"}`,
        "Cashier: Amit Sharma · Counter 1",
        `Visit: ${closed ? "Closed in preview" : "Open"}`,
      ].join("\n");
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${settlement.payment.id}.txt`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloaded(true);
    } catch {
      setError(
        "The preview receipt could not be downloaded. The recorded payment is preserved; try again.",
      );
    }
  }

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-card border border-border bg-card p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-title font-bold">Table {bill.table}</h2>
            <CashierActivityBadge id={bill.id} interactive />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{bill.visit}</p>
          <p className="mt-3 text-xs/5 text-muted-foreground">
            {bill.requestedBy} · Requested {bill.requestedAt}
          </p>
        </div>
        <Badge
          variant={paid ? "success" : settlement.status === "pending" ? "warning" : "info"}
          size="lg"
        >
          {paid ? (
            <IconChecks aria-hidden="true" />
          ) : settlement.status === "pending" ? (
            <IconClockHour3 aria-hidden="true" />
          ) : (
            <IconReceipt aria-hidden="true" />
          )}
          {closed
            ? "Visit closed"
            : paid
              ? "Paid · Visit open"
              : settlement.status === "pending"
                ? "Verification pending"
                : "Bill requested"}
        </Badge>
        <p className="flex basis-full items-start gap-2 text-xs/5 text-muted-foreground">
          <IconLock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {closed
            ? "Preview visit closed and table reset. The physical QR stays unchanged."
            : "New food ordering is locked while this visit is being settled."}
        </p>
      </header>

      {!online && (
        <Notice
          tone="warning"
          icon={<IconWifiOff aria-hidden="true" className="size-4" />}
          title={offlinePreview ? "Preview: connection lost" : "Connection lost"}
        >
          Your bill and payment details are preserved. Reconnect before recording payment or closing
          the visit.
        </Notice>
      )}

      <div className="grid items-start gap-5 min-[1400px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="final-bill-title"
          className="min-w-0 rounded-card border border-border bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="final-bill-title" className="text-heading font-bold">
              Final bill
            </h3>
            <Badge variant="neutral">{bill.orders} accepted orders</Badge>
          </div>
          <p className="mt-2 text-xs/5 text-muted-foreground">
            Rejected and canceled orders are excluded.
          </p>
          <ul className="mt-5 divide-y divide-border">
            {bill.items.map((item, index) => (
              <li key={item.name} className="flex justify-between gap-4 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold wrap-anywhere">
                    {item.name}{" "}
                    <span className="font-normal text-muted-foreground">× {item.quantity}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">#{bill.orderIds[index]}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums">
                  {cashierMoney(item.amount)}
                </p>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-3 border-t border-border pt-5 text-sm">
            <div className="flex justify-between gap-4 text-muted-foreground">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">
                {cashierMoney(cashierRecordTotal(bill) - bill.charges)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 text-muted-foreground">
              <dt>Taxes & charges</dt>
              <dd className="tabular-nums">{cashierMoney(bill.charges)}</dd>
            </div>
            <div className="flex justify-between gap-4 font-semibold">
              <dt>Final total</dt>
              <dd className="tabular-nums">{cashierMoney(cashierRecordTotal(bill))}</dd>
            </div>
            <div className="flex justify-between gap-4 text-muted-foreground">
              <dt>Payments recorded</dt>
              <dd className="tabular-nums">
                <CashierValue value={bill.previousPaid + (paid ? due : 0)} money />
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-border pt-4 text-heading font-bold">
              <dt>Balance due</dt>
              <dd className="tabular-nums">
                <CashierValue value={paid ? 0 : due} money />
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs/5 text-muted-foreground">{bill.note}</p>
        </section>

        <section
          aria-labelledby="record-payment-title"
          className="min-w-0 rounded-card border border-border bg-card p-5 sm:p-6"
        >
          <h3 id="record-payment-title" className="text-heading font-bold">
            {paid
              ? "Payment recorded"
              : settlement.status === "pending"
                ? "Check payment status"
                : "Record payment"}
          </h3>
          {paid ? (
            <div className="mt-5 space-y-5">
              <Notice
                tone="success"
                icon={<IconChecks aria-hidden="true" className="size-4" />}
                title="Preview payment recorded"
              >
                {cashierMoney(due)} via {settlement.payment?.method}.{" "}
                {closed
                  ? "This preview visit is closed."
                  : "The visit stays open until you close it below."}
              </Notice>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Preview receipt</dt>
                  <dd className="mt-1 wrap-anywhere">{settlement.payment?.id}</dd>
                </div>
                {settlement.payment?.reference && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Reference / note</dt>
                    <dd className="mt-1 wrap-anywhere">{settlement.payment.reference}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-muted-foreground">Recorded by</dt>
                  <dd className="mt-1">Amit Sharma · Counter 1 · Design preview</dd>
                </div>
              </dl>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  acknowledge([bill.id]);
                  setReceiptOpen(true);
                }}
              >
                <IconReceipt aria-hidden="true" />
                View preview receipt
              </Button>
            </div>
          ) : settlement.status === "pending" ? (
            <div className="mt-5 space-y-5">
              <Notice
                tone="warning"
                icon={<IconClockHour3 aria-hidden="true" className="size-4" />}
                title="Preview: verification pending"
              >
                The payment outcome is uncertain. Check the existing payment before recording
                another one or closing this visit.
              </Notice>
              <p className="text-sm/6 text-muted-foreground">
                Preview resolution · Choose the outcome of checking the existing payment.
              </p>
              <Button
                disabled={!online}
                className="w-full"
                onClick={() => {
                  acknowledge([bill.id]);
                  preview.resolvePending(bill.id, true);
                }}
              >
                Preview: receipt confirmed
              </Button>
              <Button
                disabled={!online}
                variant="outline"
                className="w-full"
                onClick={() => {
                  acknowledge([bill.id]);
                  preview.resolvePending(bill.id, false);
                }}
              >
                Preview: no payment received
              </Button>
            </div>
          ) : (
            <form
              className="mt-5 space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                if (!online) {
                  setError("Reconnect before recording this payment.");
                  return;
                }
                const message = validateCashierPayment(bill, draft);
                if (message) {
                  setError(message);
                  return;
                }
                setConfirmation("payment");
              }}
              noValidate
            >
              <p className="text-sm/6 text-muted-foreground">
                Verify receipt outside the app before recording it here. This preview moves no
                money.
              </p>
              <fieldset>
                <legend className="mb-3 text-sm font-semibold">Payment method</legend>
                <RadioGroup
                  value={draft.method}
                  onValueChange={(value) =>
                    update({ method: value as CashierPaymentMethod, receiptVerified: false })
                  }
                  className="grid-cols-3 gap-2"
                  aria-label="Payment method"
                >
                  {cashierPaymentMethods.map((method) => (
                    <label
                      key={method}
                      className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-control border px-2 text-sm ${draft.method === method ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border"}`}
                    >
                      <RadioGroupItem value={method} />
                      {method}
                    </label>
                  ))}
                </RadioGroup>
              </fieldset>
              {draft.method === "Cash" && (
                <Field>
                  <FieldLabel htmlFor="cash-received">Cash received</FieldLabel>
                  <Input
                    id="cash-received"
                    inputMode="numeric"
                    type="number"
                    min={due}
                    step="1"
                    placeholder={`At least ${cashierMoney(due)}`}
                    value={draft.cashReceived}
                    onChange={(event) =>
                      update({ cashReceived: event.target.value, receiptVerified: false })
                    }
                    aria-describedby="cash-help"
                  />
                  <FieldDescription id="cash-help">
                    Full balance: {cashierMoney(due)}. Enter whole rupees.
                  </FieldDescription>
                  {Number.isFinite(Number(draft.cashReceived)) &&
                    Number(draft.cashReceived) >= due &&
                    draft.cashReceived.trim() && (
                      <p className="flex justify-between gap-3 text-sm font-semibold">
                        <span>Change to return</span>
                        <span className="tabular-nums">
                          <CashierValue value={Number(draft.cashReceived) - due} money />
                        </span>
                      </p>
                    )}
                </Field>
              )}
              <Field>
                <FieldLabel htmlFor="payment-reference">
                  {draft.method === "UPI" ? "UPI reference" : "Reference / note (optional)"}
                </FieldLabel>
                <Input
                  id="payment-reference"
                  value={draft.reference}
                  maxLength={180}
                  onChange={(event) =>
                    update({ reference: event.target.value, receiptVerified: false })
                  }
                  placeholder={
                    draft.method === "UPI"
                      ? "Verified transaction reference"
                      : "Add a short payment note"
                  }
                  aria-describedby="reference-help"
                />
                <FieldDescription id="reference-help">
                  {draft.method === "UPI"
                    ? "Check the received transaction; a guest screenshot alone is not verification."
                    : "Use a reference that helps identify this receipt."}
                </FieldDescription>
              </Field>
              <div className="space-y-1 rounded-inset bg-muted/60 p-3">
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={draft.amountVerified}
                    onCheckedChange={(checked) => update({ amountVerified: checked })}
                  />
                  <span>
                    Amount matches <strong>{cashierMoney(due)}</strong>
                  </span>
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={draft.receiptVerified}
                    onCheckedChange={(checked) => update({ receiptVerified: checked })}
                  />
                  <span>
                    {draft.method === "Cash"
                      ? "Cash counted and change checked"
                      : "Payment receipt verified"}
                  </span>
                </label>
              </div>
              {error && <FieldError role="alert">{error}</FieldError>}
              <Button type="submit" size="lg" className="w-full" disabled={!online}>
                <IconCashBanknote aria-hidden="true" />
                Review payment
              </Button>
              <p className="text-xs/5 text-muted-foreground">
                Recording payment and closing the visit are separate actions.
              </p>
            </form>
          )}
        </section>
      </div>

      <section
        aria-labelledby="close-visit-title"
        className="space-y-4 rounded-card border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <IconShieldCheck aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
          <div>
            <h3 id="close-visit-title" className="text-heading font-bold">
              {closed ? "Visit complete" : "Close visit & reset table"}
            </h3>
            <p className="mt-2 text-sm/6 text-muted-foreground">
              {closed
                ? "Preview complete. The next guest would receive a new, private table visit."
                : paid
                  ? "Payment is recorded. Confirm the guests have finished before making the table available again."
                  : "This step unlocks only after the full payment is recorded. Never close an unpaid visit as Paid."}
            </p>
          </div>
        </div>
        {!closed && (
          <Button
            variant={paid ? "default" : "outline"}
            disabled={!paid || !online}
            onClick={() => setConfirmation("close")}
            className="w-full sm:w-auto"
          >
            <IconLock aria-hidden="true" />
            Close visit & reset table
          </Button>
        )}
      </section>

      <AlertDialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <AlertDialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmation === "close"
                ? `Close Table ${bill.table}’s visit?`
                : "Record this preview payment?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation === "close"
                ? "Confirm the guests have finished. This completes the preview visit and makes the sample table available. The physical QR stays unchanged."
                : `${cashierMoney(due)} via ${draft.method} for Table ${bill.table}, ${bill.visit}. Receipt and amount must already be verified. This changes the design preview only.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!online && (
            <Notice tone="warning" icon={<IconWifiOff aria-hidden="true" className="size-4" />}>
              Reconnect to continue. Your review is preserved.
            </Notice>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Keep reviewing</AlertDialogCancel>
            <AlertDialogAction
              disabled={!online}
              onClick={() => {
                if (!online) return;
                acknowledge([bill.id]);
                if (confirmation === "payment") {
                  const message = preview.recordPayment(bill.id, outcome, due);
                  setError(message ?? "");
                } else if (confirmation === "close") preview.closeVisit(bill.id);
                setConfirmation(null);
              }}
            >
              {confirmation === "close" ? "Close preview visit" : "Record preview payment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Preview receipt · Table {bill.table}</DialogTitle>
            <DialogDescription>{bill.visit} · Not a payment or tax receipt</DialogDescription>
          </DialogHeader>
          <Notice
            tone="success"
            icon={<IconChecks aria-hidden="true" className="size-4" />}
            title="Payment recorded in preview"
          >
            {cashierMoney(due)} · {settlement.payment?.method}
          </Notice>
          <p className="text-sm/6 wrap-anywhere">
            Receipt {settlement.payment?.id}
            <br />
            Amit Sharma · Counter 1<br />
            {closed ? "Visit closed in preview" : "Visit remains open"}
          </p>
          <Button variant="outline" onClick={downloadReceipt}>
            <IconDownload aria-hidden="true" />
            Download preview receipt
          </Button>
          {downloaded && (
            <p role="status" className="text-xs/5 text-muted-foreground">
              Preview receipt download prepared.
            </p>
          )}
          {error && <FieldError role="alert">{error}</FieldError>}
        </DialogContent>
      </Dialog>
      <p role="status" className="sr-only">
        {closed
          ? "Preview visit closed and table reset."
          : paid
            ? "Preview payment recorded. Visit closure is available."
            : settlement.status === "pending"
              ? "Payment verification pending."
              : ""}
      </p>
    </>
  );
}
