"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import {
  IconArrowLeft,
  IconArrowRight,
  IconChecks,
  IconChefHat,
  IconChevronDown,
  IconClipboardList,
  IconInfoCircle,
  IconLock,
  IconPlus,
  IconSearch,
  IconShoppingBag,
  IconTrash,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { ActivityRecord } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { Field, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Input } from "@workspace/ui/components/m3e/input";
import { ScrollArea } from "@workspace/ui/components/m3e/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Notice } from "@workspace/ui/components/notice";
import { QuantityControl } from "@workspace/ui/components/quantity-control";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { TextareaField } from "@workspace/ui/components/textarea-field";

import {
  floorManualOrderLimits,
  type ManualOrderDraft,
  validateManualOrder,
} from "@/lib/floor-manual-order";
import { configuredItemId, itemConfiguration, resolveMenuItem } from "@/lib/menu-options";
import { orderPricing, orderTaxLabel } from "@/lib/order-pricing";

import Link from "@/components/service/operation-navigation";

import type { FloorOrder } from "@/data/static/floor-staff-dashboard";

import { FloorActivityBadge } from "./floor-staff-activity";
import styles from "./floor-staff-manual-order.module.css";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import {
  FloorCount,
  FloorMoney,
  FloorOrderItems,
  FloorPreviewNotice,
} from "./floor-staff-service-shared";

const spiceBadgeVariants = {
  Mild: "mild",
  Medium: "medium",
  Hot: "hot",
} as const;

export function FloorStaffManualOrder() {
  const {
    menu: floorStaffMenu,
    billing,
    categories: floorMenuCategories,
    orderingPaused,
    tables,
    online,
    manualOrderTable,
    setManualOrderTable,
    manualOrderDrafts,
    setManualOrderDraft,
    submitManualOrder,
  } = useFloorStaffPreview();
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [submission, setSubmission] = useState<FloorOrder | null>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const table = tables.find((entry) => entry.number === manualOrderTable);
  const visitId = table?.visitId ?? "";
  const canOrder = Boolean(visitId && table?.bill === "open" && !orderingPaused);
  const draft: ManualOrderDraft = manualOrderDrafts[visitId] ?? {
    visitId,
    key: "",
    lines: [],
    note: "",
  };
  const lines = draft.lines.flatMap((line) => {
    const item = resolveMenuItem({ items: floorStaffMenu }, line.itemId);
    return item ? [{ ...line, item }] : [];
  });
  const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const pricing = orderPricing(
    lines.reduce((sum, line) => sum + line.quantity * line.item.price, 0),
    billing,
  );
  const total = pricing.total;
  const query = search.trim().toLowerCase();
  const visibleMenu = floorStaffMenu.filter(
    (item) =>
      (category === "all" || item.categoryIds.includes(category)) &&
      (!query ||
        `${item.name} ${item.description} ${item.tags.join(" ")}`.toLowerCase().includes(query)),
  );
  const tableOptions = tables.map((entry) => ({
    value: String(entry.number),
    label: `Table ${entry.number} · ${!entry.visitId ? "No active visit" : entry.bill !== "open" ? "Billing locked" : `${entry.guests} ${entry.guests === 1 ? "guest" : "guests"}`}`,
    available: Boolean(entry.visitId && entry.bill === "open"),
  }));

  useEffect(() => {
    if (submission) successRef.current?.focus();
  }, [submission]);
  useEffect(() => {
    if (reviewing) summaryRef.current?.focus({ preventScroll: true });
  }, [reviewing]);

  function updateDraft(changes: Partial<ManualOrderDraft>) {
    if (!visitId) return;
    setManualOrderDraft({ ...draft, ...changes, visitId, key: crypto.randomUUID() });
    setReviewing(false);
    setError("");
  }

  function changeQuantity(itemId: string, value: number) {
    const existing = draft.lines.find((line) => line.itemId === itemId);
    const updated =
      value === 0
        ? draft.lines.filter((line) => line.itemId !== itemId)
        : existing
          ? draft.lines.map((line) =>
              line.itemId === itemId ? { ...line, quantity: value } : line,
            )
          : [...draft.lines, { itemId, quantity: value, note: "" }];
    updateDraft({ lines: updated });
    const name = floorStaffMenu.find((item) => item.id === itemId)?.name ?? "Item";
    setAnnouncement(
      value === 0 ? `${name} removed from this order.` : `${name} quantity ${value}.`,
    );
    if (value === 0)
      requestAnimationFrame(() => summaryRef.current?.focus({ preventScroll: true }));
  }

  function reviewOrder() {
    const message = validateManualOrder(draft, table, floorStaffMenu);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    setReviewing(true);
    summaryRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
  }

  function sendOrder() {
    const result = submitManualOrder(draft);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setSubmission(result.order);
    setReviewing(false);
    setError("");
  }

  return (
    <div className={styles.page}>
      <span role="status" aria-atomic="true" className="sr-only">
        {announcement}
      </span>
      <FloorPreviewNotice showFeedback={false} />
      {submission ? (
        <ActivityRecord ids={[`order:${submission.id}`]}>
          <div ref={successRef} tabIndex={-1} className={styles.success}>
            <span className={styles.successIcon}>
              <IconChecks aria-hidden="true" className="size-7" />
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="info" size="lg">
                <IconChecks aria-hidden="true" />
                Accepted
              </Badge>
              <FloorActivityBadge id={`order:${submission.id}`} interactive />
            </div>
            <h2 className="mt-4 text-title font-bold">Preview order accepted</h2>
            <p className="mt-2 text-sm/6 text-muted-foreground">
              Order #{submission.id} for Table {submission.table} is ready for kitchen preparation
              in this preview.
            </p>
            <p className="mt-1 text-xs/5 text-muted-foreground">No real order was sent.</p>
            <div className={styles.successItems}>
              <FloorOrderItems
                items={submission.items}
                lines={submission.customerOrder?.lines}
                size="lg"
              />
              {submission.note && (
                <p className="mt-4 text-sm/6 wrap-anywhere text-muted-foreground">
                  <span className="font-semibold">Kitchen note: </span>
                  {submission.note}
                </p>
              )}
              <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-base font-semibold">
                <span>Order total</span>
                <FloorMoney value={submission.total} />
              </div>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                render={<Link href={`/floor-staff/tables/${submission.table}`} />}
                nativeButton={false}
                role="link"
              >
                View table
                <IconArrowRight aria-hidden="true" />
              </Button>
              <Button variant="outline" onClick={() => setSubmission(null)}>
                Start another order
                <IconPlus aria-hidden="true" />
              </Button>
            </div>
          </div>
        </ActivityRecord>
      ) : (
        <>
          <section className={styles.tableContext} aria-label="Choose a table visit">
            <Field className={styles.tableField}>
              <FieldLabel
                htmlFor="manual-order-table"
                className="text-xs font-semibold text-muted-foreground"
              >
                Ordering for
              </FieldLabel>
              <Select
                items={tableOptions}
                value={manualOrderTable === null ? null : String(manualOrderTable)}
                onValueChange={(value) => {
                  setManualOrderTable(value ? Number(value) : null);
                  setReviewing(false);
                  setError("");
                }}
              >
                <SelectTrigger
                  id="manual-order-table"
                  aria-describedby="manual-table-help"
                  className="w-full bg-card font-semibold"
                >
                  <SelectValue placeholder="Choose a table" />
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  <SelectGroup>
                    <SelectLabel>Taking orders</SelectLabel>
                    {tableOptions
                      .filter((entry) => entry.available)
                      .map((entry) => (
                        <SelectItem key={entry.value} value={entry.value}>
                          {entry.label}
                        </SelectItem>
                      ))}
                    {!tableOptions.some((entry) => entry.available) && (
                      <p className="p-3 text-sm text-muted-foreground">
                        No active visits available
                      </p>
                    )}
                  </SelectGroup>
                  {tableOptions.some((entry) => !entry.available) && (
                    <>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>Unavailable for ordering</SelectLabel>
                        {tableOptions
                          .filter((entry) => !entry.available)
                          .map((entry) => (
                            <SelectItem key={entry.value} value={entry.value} disabled>
                              {entry.label}
                            </SelectItem>
                          ))}
                      </SelectGroup>
                    </>
                  )}
                </SelectContent>
              </Select>
            </Field>
            <div className={styles.tableHelp}>
              <p id="manual-table-help" className="text-sm/6 text-muted-foreground">
                {table?.visitId ? (
                  <>
                    <span className="font-semibold text-foreground">{table.visitId}</span>
                    <span className="mx-2">·</span>
                    <IconUsers aria-hidden="true" className="mr-1 inline size-4" />
                    <FloorCount value={table.guests} /> {table.guests === 1 ? "guest" : "guests"}
                  </>
                ) : (
                  "Choose an active table visit to begin. Each table keeps its own draft."
                )}
              </p>
              {table?.visitId && (
                <p className="mt-1 text-xs/5 text-muted-foreground">
                  Items will be added to this visit’s bill.
                </p>
              )}
            </div>
            {table?.visitId && (
              <div className={styles.tableStatus}>
                <Badge variant={canOrder ? "success" : "warning"} size="lg">
                  {canOrder ? <IconChecks aria-hidden="true" /> : <IconLock aria-hidden="true" />}
                  {canOrder ? "Active visit" : "Ordering locked"}
                </Badge>
              </div>
            )}
          </section>
          {table && !canOrder && (
            <Notice
              tone="warning"
              icon={<IconLock aria-hidden="true" className="size-4" />}
              title="This table cannot receive orders"
            >
              {!table.visitId
                ? "Open a table visit from Floor Service first."
                : orderingPaused
                  ? "Kitchen has paused new food orders. Your draft is preserved."
                  : "Cashier is settling this visit. Your draft is preserved; new food orders are locked."}
              <Link href={`/floor-staff/tables/${table.number}`} className={styles.contextLink}>
                View table
                <IconArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Notice>
          )}
          {!tables.some((entry) => entry.visitId && entry.bill === "open") && (
            <Notice tone="info" title="No tables are taking orders">
              Open an active visit from Floor Service before creating an order.
              <Link href="/floor-staff" className={styles.contextLink}>
                Go to Floor Service
                <IconArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Notice>
          )}
          <div className={styles.layout}>
            <section className="min-w-0" aria-label="Restaurant menu">
              <Tabs value={category} onValueChange={setCategory} className="gap-5">
                <div className={styles.menuToolbar}>
                  <div className="relative">
                    <label htmlFor="manual-menu-search" className="sr-only">
                      Search menu
                    </label>
                    <IconSearch
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="manual-menu-search"
                      type="search"
                      placeholder="Search dishes or ingredients"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      className="pr-12 pl-11 [&::-webkit-search-cancel-button]:appearance-none"
                    />
                    {search && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="absolute top-1/2 right-1 -translate-y-1/2"
                        aria-label="Clear menu search"
                        onClick={() => setSearch("")}
                      >
                        <IconX aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                  <TabsList variant="tonal" size="sm" aria-label="Menu categories">
                    {floorMenuCategories.map((entry) => (
                      <TabsTrigger key={entry.id} value={entry.id}>
                        {entry.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-heading font-bold">
                    {category === "all"
                      ? "Browse the menu"
                      : floorMenuCategories.find((entry) => entry.id === category)?.label}
                  </h2>
                  <p role="status" className="text-xs text-muted-foreground">
                    <FloorCount value={visibleMenu.length} />{" "}
                    {visibleMenu.length === 1 ? "item" : "items"}
                    {query ? " found" : " on the menu"}
                  </p>
                </div>
                {floorMenuCategories.map((entry) => (
                  <TabsContent key={entry.id} value={entry.id}>
                    <div className={styles.menu}>
                      {visibleMenu.length ? (
                        <ul className="divide-y divide-border">
                          {visibleMenu.map((item) => {
                            const inOrder = draft.lines.some((line) => line.itemId === item.id);
                            return (
                              <li key={item.id}>
                                <article className={styles.menuRow} aria-label={item.name}>
                                  {item.image && (
                                    <Image
                                      src={item.image}
                                      alt=""
                                      width={80}
                                      height={80}
                                      sizes="80px"
                                      draggable={false}
                                      className={styles.menuImage}
                                    />
                                  )}
                                  <div className={styles.menuCopy}>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="text-base font-semibold">{item.name}</h3>
                                      {!item.available && (
                                        <Badge variant="warning">
                                          <IconInfoCircle aria-hidden="true" />
                                          Sold out
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="mt-1 text-sm/6 text-muted-foreground">
                                      {item.description}
                                    </p>
                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                      <Badge
                                        variant={
                                          item.dietaryLabel === "Vegetarian"
                                            ? "vegetarian"
                                            : "nonVegetarian"
                                        }
                                      >
                                        {item.dietaryLabel}
                                      </Badge>
                                      <Badge variant={spiceBadgeVariants[item.spiceLabel]}>
                                        {item.spiceLabel}
                                      </Badge>
                                    </div>
                                    <p className="mt-2 text-sm font-semibold">
                                      <FloorMoney value={item.price} />
                                    </p>
                                  </div>
                                  <div className={styles.menuAction}>
                                    {inOrder ? (
                                      <span className="inline-flex min-h-11 items-center gap-2 px-4 text-sm font-medium text-muted-foreground">
                                        <IconChecks aria-hidden="true" className="size-4" />
                                        Added
                                        <span className="sr-only"> to your order: {item.name}</span>
                                      </span>
                                    ) : (
                                      <Button
                                        variant="outline"
                                        disabled={!canOrder || !item.available}
                                        aria-label={`Add ${item.name}`}
                                        onClick={() => changeQuantity(item.id, 1)}
                                      >
                                        <IconPlus aria-hidden="true" />
                                        {item.available ? "Add" : "Sold out"}
                                      </Button>
                                    )}
                                  </div>
                                </article>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <div className={styles.empty}>
                          <IconSearch
                            aria-hidden="true"
                            className="mb-3 size-6 text-muted-foreground"
                          />
                          <h3 className="text-base font-semibold">No matching dishes</h3>
                          <p className="mt-2 text-sm/6 text-muted-foreground">
                            Try another name or browse all items.
                          </p>
                          <Button
                            variant="outline"
                            className="mt-5"
                            onClick={() => {
                              setSearch("");
                              setCategory("all");
                            }}
                          >
                            Reset menu filters
                          </Button>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </section>
            <aside
              id="manual-order-summary"
              className={styles.summary}
              aria-labelledby="manual-order-summary-title"
            >
              <ScrollArea className={styles.summaryScroll}>
                <div className={styles.summaryHeader}>
                  <div>
                    <h2
                      ref={summaryRef}
                      tabIndex={-1}
                      id="manual-order-summary-title"
                      className="text-heading font-bold"
                    >
                      {reviewing ? "Review order" : "Your order"}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {table?.visitId
                        ? `Table ${table.number} · ${table.visitId}`
                        : "Choose a table to get started"}
                    </p>
                  </div>
                  <span className={styles.summaryIcon}>
                    <IconClipboardList aria-hidden="true" className="size-5" />
                  </span>
                </div>
                {lines.length ? (
                  <>
                    {reviewing && (
                      <p className="mx-5 mt-4 text-sm/6 text-muted-foreground">
                        Check the table, items, and kitchen notes before sending.
                      </p>
                    )}
                    <ul className={styles.draftLines}>
                      {lines.map((line) => (
                        <li key={line.itemId}>
                          <div className={styles.draftLineHeader}>
                            {line.item.image && (
                              <Image
                                src={line.item.image}
                                alt=""
                                width={48}
                                height={48}
                                sizes="48px"
                                draggable={false}
                                className={styles.draftLineImage}
                              />
                            )}
                            <h3 className="min-w-0 text-sm/6 font-semibold wrap-anywhere">
                              {line.item.name}
                            </h3>
                            <span className="shrink-0 text-sm/6 font-semibold">
                              <FloorMoney value={line.item.price * line.quantity} />
                            </span>
                          </div>
                          {!line.item.available && (
                            <p className="mt-2 text-sm text-restaurant-warning-ink">
                              Sold out. Remove before sending.
                            </p>
                          )}
                          {reviewing ? (
                            <>
                              <p className="mt-1 text-sm text-muted-foreground">
                                Quantity <FloorCount value={line.quantity} />
                              </p>
                              {!!line.item.selectedOptions?.length && (
                                <p className="mt-2 text-sm text-muted-foreground">
                                  {line.item.selectedOptions
                                    .map((option) => `${option.group}: ${option.name}`)
                                    .join(" · ")}
                                </p>
                              )}
                              {line.note && (
                                <p className="mt-2 text-sm/6 wrap-anywhere text-muted-foreground">
                                  Note: {line.note}
                                </p>
                              )}
                            </>
                          ) : (
                            <>
                              <div className="mt-3 flex items-center justify-between gap-3">
                                <QuantityControl
                                  value={line.quantity}
                                  onValueChange={(value) => changeQuantity(line.itemId, value)}
                                  label={line.item.name}
                                  max={
                                    canOrder && line.item.available
                                      ? floorManualOrderLimits.quantity
                                      : line.quantity
                                  }
                                  size="sm"
                                />
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Remove ${line.item.name} from order`}
                                  onClick={() => changeQuantity(line.itemId, 0)}
                                >
                                  <IconTrash aria-hidden="true" />
                                </Button>
                              </div>
                              {line.item.optionGroups?.map((group) => (
                                <fieldset key={group.id} className="mt-4 min-w-0">
                                  <legend className="text-sm font-semibold">
                                    {group.name} · {group.min ? "Required" : "Optional"} · Choose{" "}
                                    {group.min}–{group.max}
                                  </legend>
                                  {group.options.map((option) => (
                                    <label
                                      key={option.id}
                                      className="flex min-h-12 items-center gap-3 py-2 text-sm"
                                    >
                                      <input
                                        type="checkbox"
                                        className="size-5 accent-primary"
                                        checked={
                                          line.item.optionSelections?.[group.id]?.includes(
                                            option.id,
                                          ) ?? false
                                        }
                                        onChange={(event) => {
                                          const selections = line.item.optionSelections ?? {};
                                          const ids = selections[group.id] ?? [];
                                          const next = {
                                            ...selections,
                                            [group.id]: event.target.checked
                                              ? group.max === 1
                                                ? [option.id]
                                                : [...ids, option.id]
                                              : ids.filter((id) => id !== option.id),
                                          };
                                          const itemId = configuredItemId(
                                            itemConfiguration(line.itemId).itemId,
                                            next,
                                          );
                                          if (
                                            draft.lines.some(
                                              (entry) =>
                                                entry.itemId === itemId &&
                                                entry.itemId !== line.itemId,
                                            )
                                          ) {
                                            setError(
                                              "That configuration is already in the order. Adjust its quantity instead.",
                                            );
                                            return;
                                          }
                                          updateDraft({
                                            lines: draft.lines.map((entry) =>
                                              entry.itemId === line.itemId
                                                ? { ...entry, itemId }
                                                : entry,
                                            ),
                                          });
                                        }}
                                      />
                                      <span className="min-w-0 flex-1 wrap-anywhere">
                                        {option.name}
                                      </span>
                                      <FloorMoney value={option.price} />
                                    </label>
                                  ))}
                                </fieldset>
                              ))}
                              <Collapsible className={styles.itemNote}>
                                <CollapsibleTrigger
                                  render={
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className={styles.noteTrigger}
                                    />
                                  }
                                >
                                  <IconPlus aria-hidden="true" />
                                  {line.note ? "Edit kitchen note" : "Add kitchen note"}
                                  <IconChevronDown
                                    aria-hidden="true"
                                    className={styles.noteChevron}
                                  />
                                </CollapsibleTrigger>
                                <CollapsibleContent className="pt-2">
                                  <TextareaField
                                    label={`Note for ${line.item.name}`}
                                    optional
                                    value={line.note}
                                    maxLength={floorManualOrderLimits.itemNote}
                                    rows={2}
                                    className="min-h-20"
                                    placeholder="For example, no onion"
                                    onChange={(event) =>
                                      updateDraft({
                                        lines: draft.lines.map((entry) =>
                                          entry.itemId === line.itemId
                                            ? { ...entry, note: event.target.value }
                                            : entry,
                                        ),
                                      })
                                    }
                                  />
                                </CollapsibleContent>
                              </Collapsible>
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                    <div className={styles.summaryBody}>
                      {reviewing ? (
                        draft.note && (
                          <div>
                            <h3 className="text-sm font-semibold">Order note</h3>
                            <p className="mt-2 text-sm/6 wrap-anywhere text-muted-foreground">
                              {draft.note}
                            </p>
                          </div>
                        )
                      ) : (
                        <TextareaField
                          label="Order note"
                          optional
                          value={draft.note}
                          maxLength={floorManualOrderLimits.orderNote}
                          rows={2}
                          className="min-h-20"
                          placeholder="Anything the kitchen should know?"
                          onChange={(event) => updateDraft({ note: event.target.value })}
                        />
                      )}
                      <dl className="space-y-2 px-5 py-4 text-sm">
                        <div className="flex justify-between">
                          <dt>Item subtotal</dt>
                          <dd>
                            <FloorMoney value={pricing.subtotal} />
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt>{billing.chargeLabel}</dt>
                          <dd>
                            <FloorMoney value={pricing.serviceFee} />
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt>{orderTaxLabel(billing)}</dt>
                          <dd>
                            <FloorMoney value={pricing.taxes} />
                          </dd>
                        </div>
                        {pricing.roundOff !== 0 && (
                          <div className="flex justify-between">
                            <dt>Round off</dt>
                            <dd>
                              <FloorMoney value={pricing.roundOff} />
                            </dd>
                          </div>
                        )}
                      </dl>
                      <div className={styles.total}>
                        <div>
                          <span className="text-sm font-semibold">Order total</span>
                          <p className="mt-1 text-xs text-muted-foreground">
                            <FloorCount value={quantity} /> {quantity === 1 ? "item" : "items"}
                          </p>
                        </div>
                        <span className="text-title font-bold">
                          <FloorMoney value={total} />
                        </span>
                      </div>
                      {error && (
                        <Notice tone="error" role="alert">
                          {error}
                        </Notice>
                      )}
                      {!canOrder && (
                        <p className="text-sm/6 text-muted-foreground">
                          Choose an active visit that is open for ordering. This draft is preserved.
                        </p>
                      )}
                      {reviewing && !online && (
                        <p role="status" className="text-sm/6 text-muted-foreground">
                          Reconnect to send. Your items and notes are preserved.
                        </p>
                      )}
                      <Button
                        className="w-full"
                        disabled={!canOrder || (reviewing && !online)}
                        onClick={reviewing ? sendOrder : reviewOrder}
                      >
                        {reviewing ? (
                          <IconChefHat aria-hidden="true" />
                        ) : (
                          <IconClipboardList aria-hidden="true" />
                        )}
                        {reviewing ? "Send to kitchen" : "Review order"}
                        <IconArrowRight aria-hidden="true" />
                      </Button>
                      {reviewing && (
                        <Button
                          variant="ghost"
                          className="w-full"
                          onClick={() => {
                            setReviewing(false);
                            setError("");
                          }}
                        >
                          <IconArrowLeft aria-hidden="true" />
                          Edit order
                        </Button>
                      )}
                      <p className="flex items-start gap-2 text-xs/5 text-muted-foreground">
                        <IconInfoCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        <span>Design preview. No real order or payment is created.</span>
                      </p>
                    </div>
                  </>
                ) : (
                  <div className={styles.empty}>
                    <IconShoppingBag
                      aria-hidden="true"
                      className="mb-3 size-7 text-muted-foreground"
                    />
                    <h3 className="text-base font-semibold">Start with something delicious</h3>
                    <p className="mt-2 text-sm/6 text-muted-foreground">
                      {canOrder
                        ? "Add dishes from the menu. Quantities and kitchen notes can be adjusted here."
                        : "Choose an active table, then add dishes from the menu."}
                    </p>
                    {error && (
                      <Notice tone="error" role="alert">
                        {error}
                      </Notice>
                    )}
                  </div>
                )}
              </ScrollArea>
            </aside>
          </div>
          {quantity > 0 && (
            <a
              href="#manual-order-summary"
              className={styles.mobileOrder}
              onClick={() => summaryRef.current?.focus({ preventScroll: true })}
            >
              <span className="flex items-center gap-2">
                <IconShoppingBag aria-hidden="true" className="size-5" />
                View order{" "}
                <span className="text-sm opacity-80">
                  (<FloorCount value={quantity} />)
                </span>
              </span>
              <span className="flex items-center gap-3">
                <FloorMoney value={total} />
                <IconArrowRight aria-hidden="true" className="size-5" />
              </span>
            </a>
          )}
        </>
      )}
    </div>
  );
}
