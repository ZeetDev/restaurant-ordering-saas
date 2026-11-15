"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { ActivityRecord } from "@workspace/ui/behavior/activity";
import { QuantityControl } from "@workspace/ui/behavior/quantity-control";
import { TextareaField } from "@workspace/ui/behavior/textarea-field";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox as NativeM3Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { Field, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import {
  floorManualOrderLimits,
  type ManualOrderDraft,
  validateManualOrder,
} from "@/lib/floor-manual-order";
import { configuredItemId, itemConfiguration, resolveMenuItem } from "@/lib/menu-options";
import { orderPricing, orderTaxLabel } from "@/lib/order-pricing";

import Link from "@/components/service/operation-navigation";

import { type FloorOrder } from "@/data/static/floor-staff-dashboard";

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
              <Icon name="done_all" aria-hidden="true" className="size-7" />
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant={"secondary"}>
                <Icon name="done_all" aria-hidden="true" />
                Accepted
              </Badge>
              <FloorActivityBadge id={`order:${submission.id}`} interactive></FloorActivityBadge>
            </div>
            <h2 className="mt-4 text-headline-small font-bold">Preview order accepted</h2>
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
                <Icon name="arrow_forward" aria-hidden="true" />
              </Button>
              <Button onClick={() => setSubmission(null)} variant={"outline"}>
                Start another order
                <Icon name="add" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </ActivityRecord>
      ) : (
        <>
          <section className={styles.tableContext} aria-label="Choose a table visit">
            <Field>
              <FieldLabel htmlFor="manual-order-table">Ordering for</FieldLabel>
              <Select
                items={tableOptions}
                value={manualOrderTable === null ? null : String(manualOrderTable)}
                onValueChange={(value) => {
                  setManualOrderTable(value ? Number(value) : null);
                  setReviewing(false);
                  setError("");
                }}
              >
                <SelectTrigger id="manual-order-table" aria-describedby="manual-table-help">
                  <SelectValue placeholder="Choose a table"></SelectValue>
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
                      <SelectSeparator></SelectSeparator>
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
                    <Icon name="group" aria-hidden="true" className="mr-1 inline size-4" />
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
                            : "default")(canOrder ? "success" : "warning")}
                >
                  {canOrder ? (
                    <Icon name="done_all" aria-hidden="true" />
                  ) : (
                    <Icon name="lock" aria-hidden="true" />
                  )}
                  {canOrder ? "Active visit" : "Ordering locked"}
                </Badge>
              </div>
            )}
          </section>
          {table && !canOrder && (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              {<Icon name="lock" aria-hidden="true" className="size-4" />}
              <NativeM3AlertTitle>{"This table cannot receive orders"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                {!table.visitId
                  ? "Open a table visit from Floor Service first."
                  : orderingPaused
                    ? "Kitchen has paused new food orders. Your draft is preserved."
                    : "Cashier is settling this visit. Your draft is preserved; new food orders are locked."}
                <Link href={`/floor-staff/tables/${table.number}`} className={styles.contextLink}>
                  View table
                  <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
                </Link>
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {!tables.some((entry) => entry.visitId && entry.bill === "open") && (
            <NativeM3Alert variant={"info"} role={"status"}>
              <NativeM3AlertTitle>{"No tables are taking orders"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Open an active visit from Floor Service before creating an order.
                <Link href="/floor-staff" className={styles.contextLink}>
                  Go to Floor Service
                  <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
                </Link>
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <div className={styles.layout}>
            <section className="min-w-0" aria-label="Restaurant menu">
              <Tabs value={category} onValueChange={setCategory}>
                <div className={styles.menuToolbar}>
                  <div className="relative">
                    <label htmlFor="manual-menu-search" className="sr-only">
                      Search menu
                    </label>
                    <Icon
                      name="search"
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="manual-menu-search"
                      type="search"
                      placeholder="Search dishes or ingredients"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    ></Input>
                    {search && (
                      <Button
                        aria-label="Clear menu search"
                        onClick={() => setSearch("")}
                        variant={"ghost"}
                        size={"icon"}
                      >
                        <Icon name="close" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                  <TabsList aria-label="Menu categories" variant={"segmented"}>
                    {floorMenuCategories.map((entry) => (
                      <TabsTrigger key={entry.id} value={entry.id}>
                        {entry.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-title-large font-bold">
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
                                        <Badge variant={"tertiary"}>
                                          <Icon name="info" aria-hidden="true" />
                                          Sold out
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="mt-1 text-sm/6 text-muted-foreground">
                                      {item.description}
                                    </p>
                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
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
                                          item.dietaryLabel === "Vegetarian"
                                            ? "vegetarian"
                                            : "nonVegetarian",
                                        )}
                                      >
                                        {item.dietaryLabel}
                                      </Badge>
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
                                                  : "default")(spiceBadgeVariants[item.spiceLabel])}
                                      >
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
                                        <Icon
                                          name="done_all"
                                          aria-hidden="true"
                                          className="size-4"
                                        />
                                        Added
                                        <span className="sr-only"> to your order: {item.name}</span>
                                      </span>
                                    ) : (
                                      <Button
                                        disabled={!canOrder || !item.available}
                                        aria-label={`Add ${item.name}`}
                                        onClick={() => changeQuantity(item.id, 1)}
                                        variant={"outline"}
                                      >
                                        <Icon name="add" aria-hidden="true" />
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
                          <Icon
                            name="search"
                            aria-hidden="true"
                            className="mb-3 size-6 text-muted-foreground"
                          />
                          <h3 className="text-base font-semibold">No matching dishes</h3>
                          <p className="mt-2 text-sm/6 text-muted-foreground">
                            Try another name or browse all items.
                          </p>
                          <Button
                            onClick={() => {
                              setSearch("");
                              setCategory("all");
                            }}
                            variant={"outline"}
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
              <ScrollArea>
                <div className={styles.summaryHeader}>
                  <div>
                    <h2
                      ref={summaryRef}
                      tabIndex={-1}
                      id="manual-order-summary-title"
                      className="text-title-large font-bold"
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
                    <Icon name="assignment" aria-hidden="true" className="size-5" />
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
                            <p className="mt-2 text-sm text-on-tertiary-container">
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
                                ></QuantityControl>
                                <Button
                                  aria-label={`Remove ${line.item.name} from order`}
                                  onClick={() => changeQuantity(line.itemId, 0)}
                                  variant={"ghost"}
                                  size={"icon"}
                                >
                                  <Icon name="delete" aria-hidden="true" />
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
                                      <NativeM3Checkbox
                                        checked={
                                          line.item.optionSelections?.[group.id]?.includes(
                                            option.id,
                                          ) ?? false
                                        }
                                        onCheckedChange={(checked) => {
                                          const selections = line.item.optionSelections ?? {};
                                          const ids = selections[group.id] ?? [];
                                          const next = {
                                            ...selections,
                                            [group.id]: checked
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
                              <Collapsible>
                                <CollapsibleTrigger render={<Button variant={"ghost"}></Button>}>
                                  <Icon name="add" aria-hidden="true" />
                                  {line.note ? "Edit kitchen note" : "Add kitchen note"}
                                  <Icon
                                    name="expand_more"
                                    aria-hidden="true"
                                    className={styles.noteChevron}
                                  />
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                  <TextareaField
                                    label={`Note for ${line.item.name}`}
                                    optional
                                    value={line.note}
                                    maxLength={floorManualOrderLimits.itemNote}
                                    rows={2}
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
                                  ></TextareaField>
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
                          placeholder="Anything the kitchen should know?"
                          onChange={(event) => updateDraft({ note: event.target.value })}
                        ></TextareaField>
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
                        <span className="text-headline-small font-bold">
                          <FloorMoney value={total} />
                        </span>
                      </div>
                      {error && (
                        <NativeM3Alert variant={"destructive"} role={"alert"}>
                          <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
                        </NativeM3Alert>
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
                        disabled={!canOrder || (reviewing && !online)}
                        onClick={reviewing ? sendOrder : reviewOrder}
                      >
                        {reviewing ? (
                          <Icon name="chef_hat" aria-hidden="true" />
                        ) : (
                          <Icon name="assignment" aria-hidden="true" />
                        )}
                        {reviewing ? "Send to kitchen" : "Review order"}
                        <Icon name="arrow_forward" aria-hidden="true" />
                      </Button>
                      {reviewing && (
                        <Button
                          onClick={() => {
                            setReviewing(false);
                            setError("");
                          }}
                          variant={"ghost"}
                        >
                          <Icon name="arrow_back" aria-hidden="true" />
                          Edit order
                        </Button>
                      )}
                      <p className="flex items-start gap-2 text-xs/5 text-muted-foreground">
                        <Icon name="info" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        <span>Design preview. No real order or payment is created.</span>
                      </p>
                    </div>
                  </>
                ) : (
                  <div className={styles.empty}>
                    <Icon
                      name="shopping_bag"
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
                      <NativeM3Alert variant={"destructive"} role={"alert"}>
                        <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
                      </NativeM3Alert>
                    )}
                  </div>
                )}
              </ScrollArea>
            </aside>
          </div>
          {quantity > 0 && (
            <div className={styles.mobileOrder}>
              <Button
                nativeButton={false}
                render={
                  <a
                    href="#manual-order-summary"
                    onClick={() => summaryRef.current?.focus({ preventScroll: true })}
                  />
                }
              >
                <Icon name="shopping_bag" aria-hidden="true" className="size-5" />
                View order (<FloorCount value={quantity} />) ·
                <FloorMoney value={total} />
                <Icon name="arrow_forward" aria-hidden="true" className="size-5" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
