"use client";

import { useState } from "react";
import Image from "next/image";

import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowUpRight,
  IconChecks,
  IconClockHour3,
  IconMinus,
  IconPlus,
  IconSearch,
  IconShieldCheck,
  IconTicket,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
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
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Input } from "@workspace/ui/components/m3e/input";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/m3e/radio-group";
import { Notice } from "@workspace/ui/components/notice";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";

import {
  newTokenDraft,
  tokenBill,
  type TokenDraft,
  validateToken,
} from "@/lib/cashier-counter-tokens";
import { cashierItemLabel, cashierOptionSummary } from "@/lib/cashier-receipts";
import { previewReferenceSearch } from "@/lib/preview-reference";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { FullPreviewReference, PreviewReference } from "@/components/preview-reference";
import Link from "@/components/service/operation-navigation";

import {
  cashierMoney,
  cashierSnapshotLabel,
  cashierTokenFoodImages,
} from "@/data/static/cashier-dashboard";

import { CashierActivityBadge } from "./cashier-activity";
import formStyles from "./cashier-bill-settlement.module.css";
import styles from "./cashier-counter-tokens.module.css";
import { useCashierPreview } from "./cashier-preview-provider";
import { CashierReceiptPrint } from "./cashier-receipt-print";
import { CashierValue } from "./cashier-value";

export function CashierCounterTokens({ initialTokenId }: { initialTokenId?: string }) {
  const preview = useCashierPreview();
  const billing = useRestaurantPreview().billingDraft.settings;
  const cashierTokenFixtures = preview.tokens;
  const { acknowledge } = useActivity();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("waiting");
  const [opening, setOpening] = useState(0);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [offline, setOffline] = useState(false);
  const [outcome, setOutcome] = useState<"recorded" | "pending" | "failed">("recorded");
  const selected = cashierTokenFixtures.find((t) => t.id === initialTokenId);
  function group(id: string) {
    if (preview.tokenCancellations[id]) return "canceled";
    const result = preview.tokenResults[id];
    return result?.status === "sent"
      ? "sent"
      : result || cashierTokenFixtures.find((t) => t.id === id)?.unavailable.length
        ? "review"
        : "waiting";
  }
  const visible = cashierTokenFixtures
    .filter(
      (t) =>
        group(t.id) === tab &&
        `${previewReferenceSearch(t.id)} table ${t.table} ${t.visit}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => b.minutes - a.minutes);
  useActivityOpened(
    selected ? [selected.id] : visible.map((t) => t.id),
    `token:${initialTokenId ?? "queue"}:${tab}:${opening}`,
  );
  const draft = selected
    ? (preview.tokenDrafts[selected.id] ?? newTokenDraft(selected, preview.paymentDefaults.method))
    : null;
  const result = selected ? preview.tokenResults[selected.id] : undefined;
  const cancellation = selected ? preview.tokenCancellations[selected.id] : undefined;
  const bill = selected && draft ? tokenBill(selected, draft) : null;
  const total = bill ? bill.items.reduce((s, i) => s + i.amount, bill.charges) : 0;
  function update(next: Partial<TokenDraft>) {
    if (!selected || !draft || result || cancellation) return;
    setError(preview.setTokenDraft(selected.id, { ...draft, ...next }) ?? "");
  }
  function quantity(index: number, value: number) {
    if (!draft) return;
    update({
      quantities: draft.quantities.map((q, i) => (i === index ? value : q)),
      payment: { ...draft.payment, amountVerified: false, receiptVerified: false },
    });
  }
  return (
    <div className="mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        {selected ? (
          <Link
            href="/cashier/counter-tokens"
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted"
          >
            <IconArrowLeft className="size-4" aria-hidden="true" />
            Back to tokens
          </Link>
        ) : (
          <p>Snapshot at {cashierSnapshotLabel} · Oldest first</p>
        )}
        <p>Design preview · No live payments or kitchen orders</p>
      </div>
      {initialTokenId && !selected ? (
        <Notice tone="warning" title="Token not found">
          <Link href="/cashier/counter-tokens" className="underline">
            Return to the token queue
          </Link>{" "}
          to choose an available request.
        </Notice>
      ) : !selected ? (
        <section className={styles.surface} aria-label="Counter token queue">
          <div className={styles.toolbar}>
            <Tabs
              value={tab}
              onValueChange={(v) => {
                setTab(String(v));
                setOpening((n) => n + 1);
              }}
            >
              <TabsList variant="tonal" aria-label="Token status">
                {[
                  ["waiting", "Waiting"],
                  ["sent", "Paid / sent"],
                  ["review", "Needs review"],
                  ["canceled", "Canceled"],
                ].map(([value, label]) => (
                  <TabsTrigger key={value} value={value!}>
                    {value === "sent" ? (
                      <IconChecks aria-hidden="true" />
                    ) : value === "canceled" ? (
                      <IconX aria-hidden="true" />
                    ) : value === "review" ? (
                      <IconAlertCircle aria-hidden="true" />
                    ) : (
                      <IconTicket aria-hidden="true" />
                    )}
                    {label}
                    <CashierActivityBadge
                      ids={cashierTokenFixtures
                        .filter((t) => group(t.id) === value)
                        .map((t) => t.id)}
                    />
                    <CashierValue
                      value={cashierTokenFixtures.filter((t) => group(t.id) === value).length}
                    />
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="relative w-full sm:max-w-80">
              <label htmlFor="token-search" className="sr-only">
                Search token, table or visit
              </label>
              <IconSearch
                className="pointer-events-none absolute top-4 left-4 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="token-search"
                type="search"
                placeholder="Search token, table or visit…"
                className="pl-10"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setOpening((n) => n + 1);
                }}
              />
            </div>
          </div>
          <div className="flex flex-wrap justify-between gap-3 text-xs text-muted-foreground">
            <p className="flex items-center gap-2">
              <IconClockHour3 className="size-4" aria-hidden="true" />
              Oldest tokens first
            </p>
            <p>
              Showing <CashierValue value={visible.length} /> tokens
            </p>
          </div>
          <div className="overflow-hidden rounded-card border border-border bg-card">
            <div className={styles.columns} aria-hidden="true">
              <span>Token & table</span>
              <span>Items requested</span>
              <span>Waiting for</span>
              <span />
            </div>
            {visible.map((token) => {
              const edited = preview.tokenDrafts[token.id];
              const revised = edited ? tokenBill(token, edited) : token;
              const items = revised.items;
              const result = preview.tokenResults[token.id];
              const cancellation = preview.tokenCancellations[token.id];
              const kitchenNote = edited?.note ?? newTokenDraft(token).note;
              return (
                <article
                  key={token.id}
                  className={styles.row}
                  aria-label={`Token ${token.id}, Table ${token.table}`}
                >
                  <div className={styles.identity}>
                    <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold">
                      <Link
                        href={`/cashier/counter-tokens?token=${token.id}`}
                        onClick={() => acknowledge([token.id])}
                        className={styles.tokenLink}
                      >
                        <PreviewReference id={token.id} />
                        <IconArrowUpRight
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </Link>
                      <CashierActivityBadge id={token.id} interactive />
                    </h2>
                    <p className="mt-2 text-sm text-muted-foreground">Table {token.table}</p>
                    <p className="mt-1 text-xs wrap-anywhere text-muted-foreground">
                      {token.visit}
                    </p>
                  </div>
                  <div className={styles.items}>
                    <ul className="space-y-2">
                      {items.map((item, itemIndex) => {
                        const image = cashierTokenFoodImages[item.name];
                        return (
                          <li
                            key={item.lineId ?? `${item.name}:${itemIndex}`}
                            className="flex min-w-0 items-center gap-3"
                          >
                            {image &&
                              (image.position ? (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none size-12 shrink-0 select-none"
                                  style={{
                                    backgroundImage: `url(${image.src})`,
                                    backgroundSize: "200% 200%",
                                    backgroundPosition: image.position,
                                  }}
                                />
                              ) : (
                                <Image
                                  src={image.src}
                                  width={48}
                                  height={48}
                                  sizes="48px"
                                  draggable={false}
                                  alt=""
                                  className="pointer-events-none size-12 shrink-0 object-contain select-none"
                                />
                              ))}
                            <span className="min-w-0 flex-1 text-base/6 font-semibold wrap-anywhere">
                              {cashierItemLabel(item)}
                            </span>
                            <Badge
                              variant="neutral"
                              size="lg"
                              className="shrink-0 bg-muted text-sm text-foreground tabular-nums dark:bg-muted dark:text-foreground"
                            >
                              <span aria-hidden="true">×</span>
                              <span className="sr-only">Quantity </span>
                              <CashierValue value={item.quantity} />
                            </Badge>
                          </li>
                        );
                      })}
                    </ul>
                    {kitchenNote && (
                      <p className="mt-4 text-sm/6 text-muted-foreground">
                        <strong>Kitchen note: </strong>
                        {kitchenNote}
                      </p>
                    )}
                    {group(token.id) === "review" && (
                      <p className="mt-4 flex items-start gap-2 text-xs/5 font-semibold text-restaurant-warning-ink">
                        <IconAlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        {result ? "Payment outcome uncertain" : "Item availability needs attention"}
                      </p>
                    )}
                  </div>
                  <div className={styles.timing}>
                    <Badge
                      variant={
                        cancellation ? "neutral" : result?.status === "sent" ? "success" : "warning"
                      }
                    >
                      {cancellation ? (
                        <IconX aria-hidden="true" className="size-3.5" />
                      ) : (
                        <IconClockHour3 aria-hidden="true" className="size-3.5" />
                      )}
                      {cancellation ? "Canceled" : `${token.minutes} min`}
                    </Badge>
                    <p className="mt-2 text-xs/5 text-muted-foreground">
                      {cancellation
                        ? "No payment or order"
                        : result?.status === "sent"
                          ? "Paid / sent"
                          : result
                            ? "Check payment"
                            : "Awaiting payment"}
                    </p>
                  </div>
                  <div className={styles.actions}>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {cancellation ? "Amount collected" : "Order total"}
                      </p>
                      <p className="mt-1 text-base font-bold">
                        <CashierValue
                          value={
                            cancellation
                              ? 0
                              : (result?.amount ??
                                items.reduce((sum, item) => sum + item.amount, revised.charges))
                          }
                          money
                        />
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      render={<Link href={`/cashier/counter-tokens?token=${token.id}`} />}
                      onClick={() => acknowledge([token.id])}
                    >
                      <IconTicket className="size-4" aria-hidden="true" />
                      {tab === "sent" ? "View order" : cancellation ? "View token" : "Review token"}
                    </Button>
                  </div>
                </article>
              );
            })}
            {!visible.length && (
              <div className="space-y-3 p-8 text-center">
                <IconTicket className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
                <h2 className="text-lg font-bold">
                  {query
                    ? "No matching tokens"
                    : tab === "canceled"
                      ? "No canceled tokens"
                      : tab === "sent"
                        ? "No paid tokens yet"
                        : "You’re all caught up"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {query
                    ? "Try another token, table or visit."
                    : "Tokens will appear here when they reach this stage."}
                </p>
                {query && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setOpening((n) => n + 1);
                    }}
                  >
                    Clear search
                  </Button>
                )}
              </div>
            )}
          </div>
          <Notice
            icon={<IconShieldCheck className="size-4" aria-hidden="true" />}
            title="A token is a request, not an order"
          >
            Review items with the guest and verify received payment before creating the final order.
          </Notice>
        </section>
      ) : (
        draft && (
          <>
            <header className={formStyles.visitHeader}>
              <div className="flex items-center gap-4">
                <span className={styles.ticket}>
                  <IconTicket className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-title font-bold break-all">
                    Token <PreviewReference id={selected.id} />
                  </h2>
                  <FullPreviewReference id={selected.id} />
                  <p className="mt-2 text-sm text-muted-foreground">
                    Table {selected.table} · {selected.visit} · {selected.minutes} min waiting
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  cancellation ? "neutral" : result?.status === "sent" ? "success" : "warning"
                }
              >
                {cancellation ? (
                  <IconX aria-hidden="true" />
                ) : result?.status === "sent" ? (
                  <IconChecks aria-hidden="true" />
                ) : (
                  <IconClockHour3 aria-hidden="true" />
                )}
                {cancellation
                  ? "Canceled · Preview"
                  : result?.status === "sent"
                    ? "Paid / sent · Preview"
                    : result
                      ? "Needs review"
                      : "Awaiting payment"}
              </Badge>
              <div className={formStyles.headerFooter}>
                <p className="text-sm text-muted-foreground">
                  {cancellation
                    ? "Token canceled. No payment or kitchen order was created."
                    : result?.status === "sent"
                      ? "One preview order created. This token cannot be charged again."
                      : "Review items → Verify payment → Create order"}
                </p>
                <p className="text-xs text-muted-foreground">Kitchen owns preparation</p>
              </div>
            </header>
            <div className={formStyles.workspace}>
              <section className={formStyles.billPanel} aria-labelledby="token-items">
                <div className="flex flex-wrap justify-between gap-3">
                  <h3 id="token-items" className="text-heading font-bold">
                    {result ? "Final order" : "Review items"}
                  </h3>
                  <Badge variant="neutral">
                    <CashierValue value={draft.quantities.reduce((a, b) => a + b, 0)} /> items
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Confirm changes and the final total with the guest.
                </p>
                <ul className="mt-4 divide-y divide-border">
                  {selected.items.map((item, index) => {
                    const image = cashierTokenFoodImages[item.name];
                    const q = draft.quantities[index] ?? 0;
                    const unavailable =
                      selected.unavailableItemIds && item.lineId
                        ? selected.unavailableItemIds.includes(item.lineId)
                        : selected.unavailable.includes(item.name);
                    return (
                      <li
                        key={item.lineId ?? `${item.name}:${index}`}
                        className="flex flex-wrap items-center gap-3 py-5"
                      >
                        {image &&
                          (image.position ? (
                            <span
                              role="img"
                              aria-label={item.name}
                              className="size-14 shrink-0"
                              style={{
                                backgroundImage: `url(${image.src})`,
                                backgroundSize: "200% 200%",
                                backgroundPosition: image.position,
                              }}
                            />
                          ) : (
                            <Image
                              src={image.src}
                              width={64}
                              height={64}
                              alt=""
                              className="size-14 shrink-0 object-contain"
                            />
                          ))}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold">{item.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {cashierMoney(item.amount / item.quantity)} each
                          </p>
                          {cashierOptionSummary(item) && (
                            <p className="mt-2 text-sm text-muted-foreground">
                              {cashierOptionSummary(item)}
                            </p>
                          )}
                          {item.instructions && (
                            <p className="mt-2 text-sm/6 text-muted-foreground">
                              {item.instructions}
                            </p>
                          )}
                          {unavailable && q > 0 && (
                            <p className="mt-1 text-xs font-semibold text-restaurant-error-ink">
                              Unavailable · Remove to continue
                            </p>
                          )}
                          {q === 0 && (
                            <p className="mt-1 text-xs text-muted-foreground">Removed from order</p>
                          )}
                        </div>
                        <p className="text-sm font-semibold">
                          <CashierValue value={(q * item.amount) / item.quantity} money />
                        </p>
                        {!result && !cancellation && (
                          <div className="flex w-full items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              aria-label={`Decrease ${cashierItemLabel(item)}, line ${index + 1}`}
                              disabled={!q}
                              onClick={() => quantity(index, q - 1)}
                            >
                              <IconMinus />
                            </Button>
                            <span className="min-w-8 text-center text-sm font-semibold">
                              <CashierValue value={q} />
                            </span>
                            <Button
                              variant="outline"
                              size="icon"
                              aria-label={`Increase ${cashierItemLabel(item)}, line ${index + 1}`}
                              disabled={q >= 20 || unavailable}
                              onClick={() => quantity(index, q + 1)}
                            >
                              <IconPlus />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Remove ${cashierItemLabel(item)}, line ${index + 1}`}
                              disabled={!q}
                              onClick={() => quantity(index, 0)}
                            >
                              <IconTrash />
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="space-y-4 border-t border-dashed border-border pt-5">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Taxes & charges</span>
                    <span>
                      <CashierValue value={bill?.charges ?? selected.charges} money />
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-lg font-bold">
                    <span>Final total</span>
                    <span className="text-2xl">
                      <CashierValue value={total} money />
                    </span>
                  </div>
                </div>
                <Field className="mt-6">
                  <FieldLabel htmlFor="token-note">Kitchen note (optional)</FieldLabel>
                  <textarea
                    id="token-note"
                    maxLength={300}
                    rows={3}
                    disabled={!!result || !!cancellation}
                    value={draft.note}
                    onChange={(e) => update({ note: e.target.value })}
                    placeholder="Add preparation instructions…"
                    className="w-full resize-y rounded-none border border-input bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </Field>
              </section>
              <section className={formStyles.paymentPanel} aria-labelledby="token-payment">
                <h3 id="token-payment" className="text-heading font-bold">
                  {cancellation
                    ? "Token canceled"
                    : result?.status === "sent"
                      ? "Payment & order confirmed"
                      : result
                        ? "Check payment status"
                        : "Verify payment"}
                </h3>
                <div className={formStyles.paymentAmount}>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {cancellation
                        ? "Amount collected"
                        : result
                          ? "Payment amount"
                          : "Amount to collect"}
                    </p>
                    <p className="mt-1 text-display font-bold">
                      <CashierValue value={cancellation ? 0 : (result?.amount ?? total)} money />
                    </p>
                  </div>
                  <IconShieldCheck className="size-7 text-primary" aria-hidden="true" />
                </div>
                {cancellation ? (
                  <div className="mt-6 space-y-4">
                    <Notice title="Preview: token canceled" icon={<IconX className="size-4" />}>
                      No payment was collected and no kitchen order was created. This token no
                      longer blocks the final bill.
                    </Notice>
                    <p className="text-sm/6 wrap-anywhere">
                      <strong>Reason: </strong>
                      {cancellation.reason}
                    </p>
                    <p role="status" className="text-sm text-muted-foreground">
                      The table visit stays open. A new order needs a new request.
                    </p>
                  </div>
                ) : result ? (
                  <div className="mt-6 space-y-6">
                    <Notice
                      tone={result.status === "sent" ? "success" : "warning"}
                      title={
                        result.status === "sent"
                          ? "Preview: paid and sent to Kitchen"
                          : "Preview: payment outcome uncertain"
                      }
                    >
                      {result.status === "sent"
                        ? "Payment and order creation completed together in this prototype. No real payment or kitchen order was sent."
                        : "No kitchen order has been created. Check the existing payment before taking another payment."}
                    </Notice>
                    <dl className="space-y-3 text-sm">
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">Method</dt>
                        <dd>{result.method}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">
                          {result.status === "sent" ? "Order reference" : "Attempt reference"}
                        </dt>
                        <dd className="break-all">
                          <PreviewReference id={result.orderId} />
                        </dd>
                      </div>
                      {result.reference && (
                        <div>
                          <dt className="text-muted-foreground">Payment reference</dt>
                          <dd className="mt-1 wrap-anywhere">{result.reference}</dd>
                        </div>
                      )}
                    </dl>
                    {result.status === "pending" && (
                      <>
                        <Button
                          className="w-full"
                          disabled={offline}
                          onClick={() => setError(preview.resolveToken(selected.id, true) ?? "")}
                        >
                          Preview: payment received · Create order
                        </Button>
                        <Button
                          className="w-full"
                          variant="outline"
                          disabled={offline}
                          onClick={() => setError(preview.resolveToken(selected.id, false) ?? "")}
                        >
                          Preview: no payment received
                        </Button>
                      </>
                    )}
                    <p role="status" className="text-sm text-muted-foreground">
                      {result.status === "sent"
                        ? "Token complete. The table visit stays open."
                        : "This token is locked while the payment is checked."}
                    </p>
                    <Button
                      variant="outline"
                      className="w-full"
                      nativeButton={false}
                      render={
                        <Link
                          href={`/cashier/payment-history?receipt=${encodeURIComponent(`PREVIEW-PAY-${selected.id}`)}`}
                        />
                      }
                    >
                      View payment record
                    </Button>
                    {result.status === "sent" && (
                      <CashierReceiptPrint
                        key={selected.id}
                        receiptId={`PREVIEW-PAY-${selected.id}`}
                      />
                    )}
                  </div>
                ) : (
                  <form
                    className={formStyles.paymentForm}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (offline) {
                        setError("Restore the preview connection before continuing.");
                        return;
                      }
                      const message = validateToken(selected, draft);
                      setError(message ?? "");
                      if (!message) setConfirm(true);
                    }}
                    noValidate
                  >
                    <p className="text-sm/6 text-muted-foreground">
                      Verify receipt outside the app. Recording this preview payment creates one
                      sample order.
                    </p>
                    <fieldset>
                      <legend className="mb-3 text-sm font-semibold">Payment method</legend>
                      <RadioGroup
                        className="grid-cols-3 gap-2"
                        value={draft.payment.method}
                        onValueChange={(value) =>
                          update({
                            payment: {
                              ...draft.payment,
                              method: value as "Cash" | "UPI" | "Other",
                              receiptVerified: false,
                            },
                          })
                        }
                      >
                        {(["Cash", "UPI", "Other"] as const)
                          .filter((method) => billing.cashierMethods[method])
                          .map((method) => (
                            <label
                              key={method}
                              className={formStyles.methodTile}
                              data-selected={draft.payment.method === method}
                            >
                              <RadioGroupItem value={method} className={formStyles.methodRadio} />
                              <Image
                                src={`/images/payments/${method.toLowerCase()}.png`}
                                width={36}
                                height={36}
                                alt=""
                                className="size-8 shrink-0 object-contain"
                              />
                              <span className="text-sm font-semibold">
                                {method === "UPI" ? billing.upiLabel : method}
                              </span>
                            </label>
                          ))}
                      </RadioGroup>
                    </fieldset>
                    {draft.payment.method === "Cash" && (
                      <Field>
                        <FieldLabel htmlFor="token-cash">Cash received</FieldLabel>
                        <Input
                          id="token-cash"
                          type="number"
                          inputMode="decimal"
                          min={total}
                          step="0.01"
                          value={draft.payment.cashReceived}
                          placeholder={`At least ${cashierMoney(total)}`}
                          onChange={(e) =>
                            update({
                              payment: {
                                ...draft.payment,
                                cashReceived: e.target.value,
                                receiptVerified: false,
                              },
                            })
                          }
                        />
                        {draft.payment.cashReceived.trim() &&
                          Number.isFinite(Number(draft.payment.cashReceived)) &&
                          Number(draft.payment.cashReceived) >= total && (
                            <p className="flex justify-between text-sm">
                              <span>Change to return</span>
                              <strong>
                                <CashierValue
                                  value={Number(draft.payment.cashReceived) - total}
                                  money
                                />
                              </strong>
                            </p>
                          )}
                      </Field>
                    )}
                    <Field>
                      <FieldLabel htmlFor="token-reference">
                        {draft.payment.method === "UPI"
                          ? "UPI reference (optional)"
                          : draft.payment.method === "Other"
                            ? "Payment method / reference (optional)"
                            : "Reference / note (optional)"}
                      </FieldLabel>
                      <Input
                        id="token-reference"
                        maxLength={180}
                        value={draft.payment.reference}
                        placeholder="Payment reference"
                        onChange={(e) =>
                          update({
                            payment: {
                              ...draft.payment,
                              reference: e.target.value,
                              receiptVerified: false,
                            },
                          })
                        }
                      />
                    </Field>
                    <div className={formStyles.verification}>
                      <p>
                        <IconShieldCheck className="size-4" aria-hidden="true" />
                        Confirm before recording
                      </p>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                        <Checkbox
                          checked={draft.payment.amountVerified}
                          onCheckedChange={(checked) =>
                            update({ payment: { ...draft.payment, amountVerified: !!checked } })
                          }
                        />
                        <span>
                          Guest confirmed items and total of <strong>{cashierMoney(total)}</strong>
                        </span>
                      </label>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                        <Checkbox
                          checked={draft.payment.receiptVerified}
                          onCheckedChange={(checked) =>
                            update({ payment: { ...draft.payment, receiptVerified: !!checked } })
                          }
                        />
                        <span>
                          {draft.payment.method === "Cash"
                            ? "Cash counted and change checked"
                            : "Received payment verified"}
                        </span>
                      </label>
                    </div>
                    {offline && (
                      <Notice tone="warning" title="Preview: connection lost">
                        Your edits are preserved. Restore the connection to continue.
                      </Notice>
                    )}
                    <Button type="submit" size="lg" className="w-full" disabled={offline}>
                      <IconChecks aria-hidden="true" />
                      Review payment & order
                    </Button>
                    <p className="text-xs/5 text-muted-foreground">
                      This pays only this order. The table visit stays open.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      disabled={offline}
                      onClick={() => {
                        setError("");
                        setCancelOpen(true);
                      }}
                    >
                      <IconX aria-hidden="true" />
                      Cancel unpaid token
                    </Button>
                  </form>
                )}
                {error && (
                  <FieldError className="mt-4" role="alert">
                    {error}
                  </FieldError>
                )}
              </section>
            </div>
            <AlertDialog open={confirm && preview.session === "active"} onOpenChange={setConfirm}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Record payment & create order?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Token <PreviewReference id={selected.id} /> · Table {selected.table} ·{" "}
                    {cashierMoney(total)} via {draft.payment.method}. Confirm the guest’s items and
                    received payment. This updates the design preview only.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep reviewing</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={offline}
                    onClick={() => {
                      if (offline) return;
                      acknowledge([selected.id]);
                      setError(preview.submitToken(selected.id, draft, outcome) ?? "");
                      setConfirm(false);
                    }}
                  >
                    Confirm preview payment & order
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <AlertDialog
              open={cancelOpen && preview.session === "active"}
              onOpenChange={setCancelOpen}
            >
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Cancel token <PreviewReference id={selected.id} />?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    Confirm with the guest that this request is no longer needed. This cancels the
                    unpaid request only and keeps the table visit open. Paid or uncertain payments
                    must be checked first.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Field>
                  <FieldLabel htmlFor="token-cancel-reason">
                    Cancellation reason (required)
                  </FieldLabel>
                  <Input
                    id="token-cancel-reason"
                    maxLength={180}
                    value={cancelReason}
                    onChange={(event) => {
                      setCancelReason(event.target.value);
                      setError("");
                    }}
                    placeholder="For example, guest no longer wants these items"
                  />
                </Field>
                {error && <FieldError role="alert">{error}</FieldError>}
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep token</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={offline || !cancelReason.trim() || !!result || !!cancellation}
                    onClick={(event) => {
                      acknowledge([selected.id]);
                      const message = preview.cancelToken(selected.id, cancelReason);
                      if (message) {
                        event.preventDefault();
                        setError(message);
                      } else setCancelOpen(false);
                    }}
                  >
                    Cancel preview token
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )
      )}
      <details className="border-t border-border pt-4 text-sm text-muted-foreground">
        <summary className="min-h-11 cursor-pointer py-3">Design preview controls</summary>
        <div className="flex flex-wrap items-end gap-4 py-4">
          <label className="grid gap-2">
            Payment outcome
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as typeof outcome)}
              className="min-h-11 rounded-control border border-input bg-background px-4 text-foreground"
            >
              <option value="recorded">Recorded & sent</option>
              <option value="pending">Uncertain / needs review</option>
              <option value="failed">Recording failed</option>
            </select>
          </label>
          <Button variant="outline" onClick={() => setOffline(!offline)}>
            {offline ? "Restore preview connection" : "Preview connection lost"}
          </Button>
        </div>
        <p className="text-xs/5">
          Sample edits are saved in the shared browser demo. Restore it from Bill Requests to start
          over.
        </p>
      </details>
    </div>
  );
}
