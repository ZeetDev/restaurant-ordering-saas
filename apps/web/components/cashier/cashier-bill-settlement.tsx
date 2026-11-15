"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { useActivity } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { useStickyColumns } from "@workspace/ui/hooks/use-sticky-columns";

import {
  cashierBalance,
  type CashierPaymentDraft,
  validateCashierPayment,
} from "@/lib/cashier-bills";
import {
  cashierItemLabel,
  cashierOptionSummary,
  cashierReceiptPreparationLines,
} from "@/lib/cashier-receipts";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import Link from "@/components/service/operation-navigation";
import { useOperationHref } from "@/components/service/operation-navigation";

import {
  cashierBillFoodImages,
  type CashierPaymentMethod,
  cashierPaymentMethods,
  type CashierRequestedBill,
} from "@/data/static/cashier-bill-requests";
import { cashierMoney, cashierRecordTotal } from "@/data/static/cashier-dashboard";

import { CashierActivityBadge } from "./cashier-activity";
import styles from "./cashier-bill-settlement.module.css";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierReceiptPrint } from "./cashier-receipt-print";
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
  const leftRef = useRef<HTMLElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const stickyColumn = useStickyColumns(leftRef, rightRef);
  const preview = useCashierPreview();
  const router = useRouter();
  const operationHref = useOperationHref();
  const shared = useRestaurantPreview();
  const billing = shared.billingDraft.settings;
  const openRequests = shared.requests.filter(
    (request) => request.visitId === bill.visit && !request.completed,
  );
  const { acknowledge } = useActivity();
  const [connected, setConnected] = useState(true);
  const [confirmation, setConfirmation] = useState<"payment" | "close" | "reopen" | null>(null);
  const [error, setError] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const settlement = preview.settlements[bill.id] ?? { status: "unpaid" as const };
  const draft = preview.drafts[bill.id] ?? preview.paymentDefaults;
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
          (item) => `${cashierItemLabel(item)} x ${item.quantity}: ${cashierMoney(item.amount)}`,
        ),
        `Taxes & charges: ${cashierMoney(bill.charges)}`,
        `Total: ${cashierMoney(cashierRecordTotal(bill))}`,
        `Previously paid: ${cashierMoney(bill.previousPaid)}`,
        `Recorded: ${cashierMoney(settlement.payment.amount)} · ${settlement.payment.method}`,
        `Reference: ${settlement.payment.reference || "—"}`,
        "Cashier: Amit Sharma · Counter 1",
        `Visit: ${closed ? "Closed in preview" : "Open"}`,
        ...cashierReceiptPreparationLines(bill, preview.preferences.showItemNotes),
        preview.preferences.receiptFooter,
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
      <header className={styles.visitHeader}>
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-md bg-muted text-primary">
            <Icon name="receipt_long" aria-hidden="true" className="size-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-headline-small font-bold">Table {bill.table}</h2>
              <CashierActivityBadge id={bill.id} interactive />
            </div>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span>{bill.visit}</span>
              <span>{bill.requestedBy}</span>
              <span>Requested {bill.requestedAt}</span>
            </p>
          </div>
        </div>
        <Badge
          variant={((value: string) =>
            value === "success" || value === "info" || value === "vegetarian" || value === "mild"
              ? "secondary"
              : value === "warning" || value === "medium"
                ? "tertiary"
                : value === "hot" || value === "nonVegetarian"
                  ? "destructive"
                  : value === "neutral"
                    ? "outline"
                    : "default")(
            paid ? "success" : settlement.status === "pending" ? "warning" : "info",
          )}
        >
          {paid ? (
            <Icon name="done_all" aria-hidden="true" />
          ) : settlement.status === "pending" ? (
            <Icon name="schedule" aria-hidden="true" />
          ) : (
            <Icon name="receipt_long" aria-hidden="true" />
          )}
          {closed
            ? "Visit closed"
            : paid
              ? "Paid · Visit open"
              : settlement.status === "pending"
                ? "Verification pending"
                : "Bill requested"}
        </Badge>
        <div className={styles.headerFooter}>
          <p className={styles.visitNotice}>
            <Icon name="lock" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {closed
              ? "Preview visit closed and table reset. The physical QR stays unchanged."
              : "New food ordering is locked while this visit is being settled."}
          </p>
          <ol aria-label="Settlement progress" className={styles.progress}>
            <li data-complete="true">
              <Icon name="receipt_long" aria-hidden="true" />
              Review bill
            </li>
            <li aria-current={!paid ? "step" : undefined} data-complete={paid}>
              <Icon name="payments" aria-hidden="true" />
              Record payment
            </li>
            <li aria-current={paid && !closed ? "step" : undefined} data-complete={closed}>
              <Icon name="verified_user" aria-hidden="true" />
              Close visit
            </li>
          </ol>
        </div>
      </header>

      {!online && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          {<Icon name="wifi_off" aria-hidden="true" className="size-4" />}
          <NativeM3AlertTitle>
            {offlinePreview ? "Preview: connection lost" : "Connection lost"}
          </NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Your bill and payment details are preserved. Reconnect before recording payment or
            closing the visit.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}

      <div className={styles.workspace}>
        <section
          ref={leftRef}
          style={stickyColumn === "left" ? { position: "sticky", top: 116 } : undefined}
          aria-labelledby="final-bill-title"
          className={styles.billPanel}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="final-bill-title" className="text-title-large font-bold">
              Final bill
            </h3>
            <Badge variant={"outline"}>
              <Icon name="done_all" aria-hidden="true" />
              {bill.orders} accepted orders
            </Badge>
          </div>
          <p className="mt-2 text-xs/5 text-muted-foreground">
            Rejected and canceled orders are excluded.
          </p>
          <div aria-hidden="true" className={styles.receiptColumns}>
            <span>Items ordered</span>
            <span>Amount</span>
          </div>
          <ul className="divide-y divide-border">
            {bill.items.map((item, index) => (
              <li
                key={item.lineId ?? `${bill.orderIds[index]}:${index}`}
                className={styles.foodRow}
              >
                {cashierBillFoodImages[item.name] && (
                  <Image
                    src={cashierBillFoodImages[item.name]!}
                    alt=""
                    width={64}
                    height={64}
                    sizes="64px"
                    loading={index === 0 ? "eager" : "lazy"}
                    className="size-14 shrink-0 object-contain sm:size-16"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold wrap-anywhere sm:text-base">{item.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">#{bill.orderIds[index]}</p>
                  {cashierOptionSummary(item) && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {cashierOptionSummary(item)}
                    </p>
                  )}
                  <span className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground">
                      Qty {item.quantity}
                    </span>
                    {cashierMoney(item.amount / item.quantity)} each
                  </span>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums sm:text-base">
                  {cashierMoney(item.amount)}
                </p>
              </li>
            ))}
          </ul>
          <dl className={styles.receiptTotals}>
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
            <div className={styles.balance}>
              <dt>Balance due</dt>
              <dd className="tabular-nums">
                <CashierValue value={paid ? 0 : due} money />
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs/5 text-muted-foreground">{bill.note}</p>
        </section>

        <div
          ref={rightRef}
          className="min-w-0 space-y-6"
          style={stickyColumn === "right" ? { position: "sticky", top: 116 } : undefined}
        >
          <section aria-labelledby="record-payment-title" className={styles.paymentPanel}>
            <h3 id="record-payment-title" className="text-title-large font-bold">
              {paid
                ? settlement.payment
                  ? "Payment recorded"
                  : "No payment required"
                : settlement.status === "pending"
                  ? "Check payment status"
                  : "Record payment"}
            </h3>
            <div className={styles.paymentAmount}>
              <div>
                <p className="text-sm text-muted-foreground">
                  {paid
                    ? settlement.payment
                      ? "Amount recorded"
                      : "Balance due"
                    : "Amount to collect"}
                </p>
                <p className="mt-1 text-headline-large font-bold tabular-nums">
                  <CashierValue value={due} money />
                </p>
              </div>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-background/70 text-primary">
                <Icon name="verified_user" aria-hidden="true" className="size-6" />
              </span>
            </div>
            {paid ? (
              <div className="mt-5 space-y-5">
                <NativeM3Alert variant={"default"} role={"status"}>
                  {<Icon name="done_all" aria-hidden="true" className="size-4" />}
                  <NativeM3AlertTitle>
                    {preview.emptyVisitIds.includes(bill.id)
                      ? "Unused visit closed"
                      : settlement.payment
                        ? "Preview payment recorded"
                        : "No additional payment required"}
                  </NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    {settlement.payment
                      ? `${cashierMoney(due)} via ${settlement.payment.method}. `
                      : preview.emptyVisitIds.includes(bill.id)
                        ? "This unused visit had no orders or payment. "
                        : "No additional payment was recorded. "}
                    {closed
                      ? "This preview visit is closed."
                      : "The visit stays open until you close it below."}
                  </NativeM3AlertDescription>
                </NativeM3Alert>
                <dl className="space-y-3 text-sm">
                  {settlement.payment && (
                    <div>
                      <dt className="text-xs text-muted-foreground">Preview receipt</dt>
                      <dd className="mt-1 wrap-anywhere">{settlement.payment.id}</dd>
                    </div>
                  )}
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
                {settlement.payment && (
                  <Button
                    onClick={() => {
                      acknowledge([bill.id]);
                      setReceiptOpen(true);
                    }}
                    variant={"outline"}
                  >
                    <Icon name="receipt_long" aria-hidden="true" />
                    View preview receipt
                  </Button>
                )}
                {settlement.payment && (
                  <CashierReceiptPrint
                    key={settlement.payment.id}
                    receiptId={settlement.payment.id}
                  />
                )}
              </div>
            ) : settlement.status === "pending" ? (
              <div className="mt-5 space-y-5">
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  {<Icon name="schedule" aria-hidden="true" className="size-4" />}
                  <NativeM3AlertTitle>{"Preview: verification pending"}</NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    The payment outcome is uncertain. Check the existing payment before recording
                    another one or closing this visit.
                  </NativeM3AlertDescription>
                </NativeM3Alert>
                <p className="text-sm/6 text-muted-foreground">
                  Preview resolution · Choose the outcome of checking the existing payment.
                </p>
                <Button
                  disabled={!online}
                  onClick={() => {
                    acknowledge([bill.id]);
                    setError(preview.resolvePending(bill.id, true) ?? "");
                  }}
                >
                  Preview: receipt confirmed
                </Button>
                <Button
                  disabled={!online}
                  onClick={() => {
                    acknowledge([bill.id]);
                    setError(preview.resolvePending(bill.id, false) ?? "");
                  }}
                  variant={"outline"}
                >
                  Preview: no payment received
                </Button>
              </div>
            ) : (
              <form
                className={styles.paymentForm}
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
                    aria-label="Payment method"
                  >
                    {cashierPaymentMethods
                      .filter((method) => billing.cashierMethods[method])
                      .map((method) => (
                        <label
                          key={method}
                          data-selected={draft.method === method}
                          className={styles.methodTile}
                        >
                          <RadioGroupItem value={method}></RadioGroupItem>
                          <Image
                            src={`/images/payments/${method.toLowerCase()}.png`}
                            alt=""
                            width={56}
                            height={56}
                            sizes="36px"
                            className="size-9 shrink-0 object-contain"
                          />
                          <span className="text-sm font-semibold">
                            {method === "UPI" ? billing.upiLabel : method}
                          </span>
                        </label>
                      ))}
                  </RadioGroup>
                </fieldset>
                {draft.method === "Cash" && (
                  <Field>
                    <FieldLabel htmlFor="cash-received">Cash received</FieldLabel>
                    <Input
                      id="cash-received"
                      inputMode="decimal"
                      type="number"
                      min={due}
                      step="0.01"
                      placeholder={`At least ${cashierMoney(due)}`}
                      value={draft.cashReceived}
                      onChange={(event) =>
                        update({ cashReceived: event.target.value, receiptVerified: false })
                      }
                      aria-describedby="cash-help"
                    ></Input>
                    <FieldDescription id="cash-help">
                      Full balance: {cashierMoney(due)}. Include paise when needed.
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
                    {draft.method === "UPI"
                      ? "UPI reference (optional)"
                      : draft.method === "Other"
                        ? "Payment method / reference (optional)"
                        : "Reference / note (optional)"}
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
                  ></Input>
                  <FieldDescription id="reference-help">
                    {draft.method === "UPI"
                      ? "Check the received transaction; a guest screenshot alone is not verification."
                      : draft.method === "Other"
                        ? "Add the method or a reference if available to help trace this payment."
                        : "Use a reference that helps identify this receipt."}
                  </FieldDescription>
                </Field>
                <div className={styles.verification}>
                  <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <Icon name="verified_user" aria-hidden="true" className="size-4" />
                    Confirm before recording
                  </p>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <Checkbox
                      checked={draft.amountVerified}
                      onCheckedChange={(checked) => update({ amountVerified: checked })}
                    ></Checkbox>
                    <span>
                      Amount matches <strong>{cashierMoney(due)}</strong>
                    </span>
                  </label>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <Checkbox
                      checked={draft.receiptVerified}
                      onCheckedChange={(checked) => update({ receiptVerified: checked })}
                    ></Checkbox>
                    <span>
                      {draft.method === "Cash"
                        ? "Cash counted and change checked"
                        : "Payment receipt verified"}
                    </span>
                  </label>
                </div>
                {error && <FieldError role="alert">{error}</FieldError>}
                <Button type="submit" disabled={!online}>
                  <Icon name="payments" aria-hidden="true" />
                  Review payment
                </Button>
                <p className="text-xs/5 text-muted-foreground">
                  Recording payment and closing the visit are separate actions.
                </p>
              </form>
            )}
          </section>

          <section aria-labelledby="close-visit-title" className={styles.closePanel}>
            <div className="flex items-start gap-3">
              <Icon
                name="verified_user"
                aria-hidden="true"
                className="mt-1 size-5 shrink-0 text-primary"
              />
              <div>
                <h3 id="close-visit-title" className="text-title-large font-bold">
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
            {!closed && openRequests.length > 0 && (
              <NativeM3Alert id="close-service-requests" variant={"tertiary"} role={"status"}>
                <NativeM3AlertTitle>{"Service requests still open"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  Complete these requests with Floor Staff before closing this visit:
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {openRequests.map((request) => (
                      <li key={request.id} className="wrap-anywhere">
                        {request.label}
                        {request.message ? ` · ${request.message}` : ""}
                      </li>
                    ))}
                  </ul>
                  <Button
                    nativeButton={false}
                    render={<Link href="/floor-staff/service-requests" />}
                    variant={"outline"}
                  >
                    Review service requests
                  </Button>
                </NativeM3AlertDescription>
              </NativeM3Alert>
            )}
            {error && paid && <FieldError role="alert">{error}</FieldError>}
            {!closed && (
              <Button
                disabled={!paid || !online || openRequests.length > 0}
                aria-describedby={openRequests.length ? "close-service-requests" : undefined}
                onClick={() => setConfirmation("close")}
                variant={paid ? "default" : "outline"}
              >
                <Icon name="lock" aria-hidden="true" />
                Close visit & reset table
              </Button>
            )}
            {settlement.status === "unpaid" && !settlement.payment && (
              <Button
                disabled={!online}
                onClick={() => setConfirmation("reopen")}
                variant={"outline"}
              >
                Cancel settlement & reopen ordering
              </Button>
            )}
          </section>
        </div>
      </div>

      <AlertDialog
        open={confirmation !== null && preview.session === "active"}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmation === "reopen"
                ? `Reopen ordering for Table ${bill.table}?`
                : confirmation === "close"
                  ? `Close Table ${bill.table}’s visit?`
                  : "Record this preview payment?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation === "reopen"
                ? "Confirm the guest wants to order more. Only an unpaid settlement can be canceled. The existing visit, orders and notes are preserved; no payment is changed."
                : confirmation === "close"
                  ? "Confirm the guests have finished. This completes the preview visit and makes the sample table available. The physical QR stays unchanged."
                  : `${cashierMoney(due)} via ${draft.method} for Table ${bill.table}, ${bill.visit}. Receipt and amount must already be verified. This changes the design preview only.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!online && (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              {<Icon name="wifi_off" aria-hidden="true" className="size-4" />}
              <NativeM3AlertDescription>
                Reconnect to continue. Your review is preserved.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {confirmation === "close" && openRequests.length > 0 && (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              <NativeM3AlertTitle>{"Service requests still open"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Keep reviewing and ask Floor Staff to complete the outstanding requests before
                closing this visit. The recorded payment is preserved.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Keep reviewing</AlertDialogCancel>
            <AlertDialogAction
              disabled={!online || (confirmation === "close" && openRequests.length > 0)}
              onClick={() => {
                if (!online) return;
                acknowledge([bill.id]);
                if (confirmation === "payment") {
                  const message = preview.recordPayment(bill.id, outcome, due);
                  setError(message ?? "");
                } else if (confirmation === "close") {
                  setError(preview.closeVisit(bill.id) ?? "");
                } else if (confirmation === "reopen") {
                  const message = preview.cancelBill(bill.id);
                  setError(message ?? "");
                  if (!message)
                    router.push(
                      operationHref(`/cashier/unpaid-visits?visit=${encodeURIComponent(bill.id)}`),
                    );
                }
                setConfirmation(null);
              }}
            >
              {confirmation === "reopen"
                ? "Confirm & reopen ordering"
                : confirmation === "close"
                  ? "Close preview visit"
                  : "Record preview payment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={receiptOpen && preview.session === "active"} onOpenChange={setReceiptOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Preview receipt · Table {bill.table}</DialogTitle>
            <DialogDescription>{bill.visit} · Not a payment or tax receipt</DialogDescription>
          </DialogHeader>
          <NativeM3Alert variant={"default"} role={"status"}>
            {<Icon name="done_all" aria-hidden="true" className="size-4" />}
            <NativeM3AlertTitle>{"Payment recorded in preview"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              {cashierMoney(due)} · {settlement.payment?.method}
            </NativeM3AlertDescription>
          </NativeM3Alert>
          <p className="text-sm/6 wrap-anywhere">
            Receipt {settlement.payment?.id}
            <br />
            Amit Sharma · Counter 1<br />
            {closed ? "Visit closed in preview" : "Visit remains open"}
          </p>
          <Button onClick={downloadReceipt} variant={"outline"}>
            <Icon name="download" aria-hidden="true" />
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
