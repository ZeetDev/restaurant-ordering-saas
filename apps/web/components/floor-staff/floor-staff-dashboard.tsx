"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCheck,
  ClipboardList,
  Clock3,
  Info,
  LockKeyhole,
  ReceiptText,
  Search,
  TableProperties,
  Users,
  UtensilsCrossed,
  WifiOff,
  X,
} from "lucide-react";

import { useFloorStaffPreview } from "@/components/floor-staff/floor-staff-preview-provider";

import type { FloorTable } from "@/data/static/floor-staff-dashboard";

const rupees = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
type TableFilter = "all" | "attention" | "free" | "bills";
type StatusTone = "neutral" | "success" | "warning" | "info";

function Count({ value }: { value: number }) {
  return (
    <>
      <span aria-hidden="true">
        <SlidingNumber value={value} />
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}

function TableStatus({ label, tone }: { label: string; tone: StatusTone }) {
  return (
    <Badge variant={tone} size="lg">
      {label}
    </Badge>
  );
}

function EmptyQueue({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 rounded-inset bg-muted px-4 py-5 text-sm/6 text-muted-foreground">
      <CheckCheck aria-hidden="true" className="size-5 shrink-0" />
      {children}
    </p>
  );
}

function PriorityQueueCard({
  titleId,
  title,
  description,
  badge,
  itemCount,
  emptyMessage,
  viewAllLabel,
  viewAllBadgeVariant,
  children,
}: {
  titleId: string;
  title: string;
  description: string;
  badge?: ReactNode;
  itemCount: number;
  emptyMessage: string;
  viewAllLabel: string;
  viewAllBadgeVariant: Extract<StatusTone, "success" | "warning">;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card
      className="rounded-card ring-border"
      style={{ borderRadius: "var(--radius-card)", gap: 0, paddingBlock: 0 }}
    >
      <CardHeader
        style={{
          padding: "var(--card-spacing)",
          paddingBottom: "var(--space-sm)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>
            <h2 id={titleId} className="text-heading font-bold">
              {title}
            </h2>
          </CardTitle>
          {badge}
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent style={{ padding: 0 }}>
        {itemCount === 0 ? (
          <div style={{ padding: "var(--card-spacing)" }}>
            <EmptyQueue>{emptyMessage}</EmptyQueue>
          </div>
        ) : (
          <div
            role="region"
            aria-label={`${title} items`}
            className={expanded ? undefined : "[&>ul>li:nth-child(n+2)]:hidden"}
            style={{
              paddingInline: "var(--card-spacing)",
              paddingTop: "var(--space-sm)",
              paddingBottom: "var(--card-spacing)",
            }}
          >
            {children}
          </div>
        )}
        {itemCount > 1 && (
          <div className="border-border border-t px-(--card-spacing) py-(--space-sm)">
            <Button
              variant="link"
              size="sm"
              className="w-full"
              aria-expanded={expanded}
              onClick={() => setExpanded((current) => !current)}
            >
              <span>{expanded ? "Show less" : viewAllLabel}</span>
              <ArrowRight
                aria-hidden="true"
                className={
                  expanded ? "-rotate-90 transition-transform" : "rotate-90 transition-transform"
                }
              />
              {!expanded && (
                <Badge
                  variant={viewAllBadgeVariant}
                  size="sm"
                  className="ml-2 size-5 rounded-full p-0"
                >
                  <Count value={itemCount - 1} />
                </Badge>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function VisitDetail({ table }: { table: FloorTable }) {
  const {
    orders,
    requests,
    online,
    advanceOrder,
    completeRequest,
    feedback,
    handoffBill,
    saveNote,
    startVisit,
  } = useFloorStaffPreview();
  const [confirmBill, setConfirmBill] = useState(false);
  const [note, setNote] = useState(table.note);
  const [guests, setGuests] = useState("2");
  const tableOrders = orders.filter((order) => order.table === table.number);
  const tableRequests = requests.filter(
    (request) => request.table === table.number && !request.completed,
  );
  const total = tableOrders.reduce((sum, order) => sum + order.total, 0);
  const unserved = tableOrders.some((order) => order.status !== "Served");
  const guestCount = Number(guests);
  const invalidGuests = !Number.isInteger(guestCount) || guestCount < 1 || guestCount > table.seats;

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {confirmBill ? `Hand off Table ${table.number} bill?` : `Table ${table.number}`}
        </DialogTitle>
        <DialogDescription>
          {confirmBill
            ? "Confirm the guest is ready to settle. Cashier will handle payment and close the visit."
            : table.visitId
              ? `${table.visitId} · ${table.guests} guests · Open ${table.minutes} min`
              : `${table.seats} seats · Ready for your next guests`}
        </DialogDescription>
      </DialogHeader>
      {feedback?.table === table.number && (
        <Notice tone="success" role="status" icon={<Check className="size-4" />}>
          {feedback.message}
        </Notice>
      )}
      {!online && (
        <Notice tone="warning" icon={<WifiOff className="size-4" />}>
          You’re offline. Your visit and draft note are preserved. Reconnect to continue.
        </Notice>
      )}
      {confirmBill ? (
        <>
          <div className="rounded-inset bg-muted p-4">
            <p className="flex items-center justify-between gap-3 text-sm">
              Bill total <span className="text-title font-bold tabular-nums">{rupees(total)}</span>
            </p>
            <p className="mt-3 flex gap-2 text-sm/6 text-muted-foreground">
              <LockKeyhole aria-hidden="true" className="mt-1 size-4 shrink-0" />
              New food ordering will be locked. Guest service can continue.
            </p>
          </div>
          <p className="text-sm/6 text-muted-foreground">
            Design preview: this changes sample visit state only.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmBill(false)}>
              Go back
            </Button>
            <Button
              disabled={!online}
              onClick={() => {
                handoffBill(table.number);
                setConfirmBill(false);
              }}
            >
              Confirm handoff <ArrowRight aria-hidden="true" />
            </Button>
          </DialogFooter>
        </>
      ) : !table.visitId ? (
        <>
          <Notice icon={<TableProperties className="size-4" />} title="No active visit">
            Start a visit before adding food orders to this table.
          </Notice>
          <div>
            <label htmlFor="visit-guests" className="text-sm font-semibold">
              Number of guests
            </label>
            <Input
              id="visit-guests"
              type="number"
              inputMode="numeric"
              min={1}
              max={table.seats}
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              aria-invalid={invalidGuests || undefined}
              aria-describedby="visit-guests-help"
              className="mt-2"
            />
            <p
              id="visit-guests-help"
              className={`mt-2 text-sm ${invalidGuests ? "text-restaurant-error-ink" : "text-muted-foreground"}`}
            >
              Enter 1–{table.seats} guests for this table.
            </p>
          </div>
          <Button
            disabled={!online || invalidGuests}
            onClick={() => startVisit(table.number, guestCount)}
          >
            Start preview visit <ArrowRight aria-hidden="true" />
          </Button>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-inset bg-muted p-4">
            <div>
              <p className="text-sm text-muted-foreground">Running bill</p>
              <p className="mt-1 text-title font-bold tabular-nums">{rupees(total)}</p>
            </div>
            <TableStatus
              label={
                table.bill === "settling"
                  ? "With cashier"
                  : table.bill === "requested"
                    ? "Bill requested"
                    : "Ordering open"
              }
              tone={table.bill === "open" ? "info" : "warning"}
            />
          </div>
          <section aria-labelledby="visit-orders-title">
            <h3 id="visit-orders-title" className="text-sm font-semibold">
              Orders in this visit
            </h3>
            <p className="mt-1 text-xs/5 text-muted-foreground">
              Kitchen owns preparation. Floor staff handle pickup and serving.
            </p>
            {tableOrders.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No orders yet. This visit is ready for guest ordering.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {tableOrders.map((order) => (
                  <li key={order.id} className="space-y-2 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold">#{order.id}</span>
                      <Badge
                        size="lg"
                        variant={
                          order.status === "Ready"
                            ? "success"
                            : order.status === "Preparing"
                              ? "neutral"
                              : "info"
                        }
                      >
                        {order.status}
                      </Badge>
                    </div>
                    <p className="text-sm/6">{order.items}</p>
                    {order.note && (
                      <p className="text-xs/5 text-muted-foreground">Note: {order.note}</p>
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold tabular-nums">
                        {rupees(order.total)}
                      </span>
                      {["Ready", "Picked up"].includes(order.status) && (
                        <Button size="sm" disabled={!online} onClick={() => advanceOrder(order.id)}>
                          {order.status === "Ready" ? "Pick up" : "Mark served"}
                          <Check aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {tableRequests.length > 0 && (
            <section aria-labelledby="visit-requests-title">
              <h3 id="visit-requests-title" className="text-sm font-semibold">
                Guest requests
              </h3>
              <ul className="mt-2 divide-y divide-border">
                {tableRequests.map((request) => (
                  <li
                    key={request.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <p className="text-sm">{request.label}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!online}
                      onClick={() => completeRequest(request.id)}
                    >
                      Complete <Check aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <label htmlFor="floor-visit-note" className="text-sm font-semibold">
              Visit note
            </label>
            <Textarea
              id="floor-visit-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              placeholder="Details to help the floor team…"
              className="mt-2 min-h-24"
              aria-describedby="visit-note-help"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p id="visit-note-help" className="text-xs/5 text-muted-foreground">
                For the floor team · up to 500 characters
              </p>
              <Button
                size="sm"
                variant="outline"
                disabled={!online || note.trim() === table.note}
                onClick={() => saveNote(table.number, note.trim())}
              >
                Save note
              </Button>
            </div>
          </section>
          {table.bill === "settling" ? (
            <Notice tone="info" icon={<LockKeyhole className="size-4" />} title="Bill with cashier">
              Ordering is locked. Cashier will settle payment and close this visit.
            </Notice>
          ) : (
            <section className="border-t border-border pt-4">
              {unserved && (
                <p id="handoff-help" className="mb-3 text-sm/6 text-muted-foreground">
                  Serve all outstanding orders before handing the bill to cashier.
                </p>
              )}
              <Button
                className="w-full"
                variant="outline"
                disabled={!online || unserved}
                aria-describedby={unserved ? "handoff-help" : undefined}
                onClick={() => setConfirmBill(true)}
              >
                <ReceiptText aria-hidden="true" />
                {table.bill === "requested" ? "Hand bill to cashier" : "Request bill handoff"}
                <ArrowRight aria-hidden="true" />
              </Button>
            </section>
          )}
        </>
      )}
    </>
  );
}

export function FloorStaffDashboard() {
  const {
    tables,
    orders,
    requests,
    online,
    readyCount,
    requestCount,
    feedback,
    advanceOrder,
    completeRequest,
  } = useFloorStaffPreview();
  const [filter, setFilter] = useState<TableFilter>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [stickyColumn, setStickyColumn] = useState<{
    column: "tables" | "tasks" | null;
    top: number;
  }>({ column: null, top: 120 });
  const tablesRef = useRef<HTMLElement>(null);
  const priorityRef = useRef<HTMLElement>(null);
  const readyRef = useRef<HTMLElement>(null);
  const requestsRef = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const openTable = (number: number) => {
    returnFocus.current = document.activeElement as HTMLElement;
    setSelected(number);
  };
  const active = tables.filter((table) => table.visitId).length;
  const free = tables.length - active;
  const bills = tables.filter((table) => table.bill === "requested");
  const readyOrders = orders
    .filter((order) => order.status === "Ready" || order.status === "Picked up")
    .sort((a, b) => b.readyMinutes - a.readyMinutes);
  const openRequests = requests
    .filter((request) => !request.completed)
    .sort((a, b) => b.minutes - a.minutes);
  const selectedTable = tables.find((table) => table.number === selected);
  const needsAction = (table: FloorTable) =>
    table.bill === "requested" ||
    orders.some(
      (order) => order.table === table.number && ["Ready", "Picked up"].includes(order.status),
    ) ||
    openRequests.some((request) => request.table === table.number);
  const attentionCount = tables.filter(needsAction).length;
  const normalizedSearch = search
    .trim()
    .toLowerCase()
    .replace(/^table\s*/, "");
  const visibleTables = tables.filter(
    (table) =>
      (filter === "all" ||
        (filter === "free" && !table.visitId) ||
        (filter === "attention" && needsAction(table)) ||
        (filter === "bills" && table.bill === "requested")) &&
      (!normalizedSearch ||
        String(table.number).includes(normalizedSearch) ||
        table.visitId?.toLowerCase().includes(normalizedSearch)),
  );

  useEffect(() => {
    const tablesColumn = tablesRef.current;
    const tasksColumn = priorityRef.current;
    if (!tablesColumn || !tasksColumn) return;

    let animationFrame = 0;
    const updateStickyColumn = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(() => {
        if (!window.matchMedia("(min-width: 1280px)").matches) {
          setStickyColumn((current) =>
            current.column === null ? current : { column: null, top: 120 },
          );
          return;
        }

        const tablesHeight = tablesColumn.offsetHeight;
        const tasksHeight = tasksColumn.offsetHeight;
        const column =
          Math.abs(tablesHeight - tasksHeight) < 24
            ? null
            : tablesHeight < tasksHeight
              ? "tables"
              : "tasks";
        const top = 120;

        setStickyColumn((current) =>
          current.column === column && current.top === top ? current : { column, top },
        );
      });
    };

    const resizeObserver = new ResizeObserver(updateStickyColumn);
    resizeObserver.observe(tablesColumn);
    resizeObserver.observe(tasksColumn);
    window.addEventListener("resize", updateStickyColumn);
    updateStickyColumn();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateStickyColumn);
    };
  }, []);

  const goToTables = (value: TableFilter) => {
    setFilter(value);
    setSearch("");
    tablesRef.current?.scrollIntoView({ block: "start" });
  };

  const renderTables = () => (
    <>
      {visibleTables.length === 0 ? (
        <div className="rounded-inset bg-muted p-6 text-center">
          <Search aria-hidden="true" className="mx-auto mb-3 size-6 text-muted-foreground" />
          <h3 className="font-semibold">
            {search
              ? "No matching tables"
              : filter === "attention"
                ? "Your floor is caught up"
                : filter === "bills"
                  ? "No bills waiting for handoff"
                  : "No free tables right now"}
          </h3>
          <p className="mt-2 text-sm/6 text-muted-foreground">
            {search
              ? "Try a table number or visit ID."
              : "Switch to all tables to see every visit."}
          </p>
          <Button
            className="mt-4"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
          >
            Show all tables
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 min-[1600px]:grid-cols-3 sm:grid-cols-2">
          {visibleTables.map((table) => {
            const tableOrders = orders.filter((order) => order.table === table.number);
            const total = tableOrders.reduce((sum, order) => sum + order.total, 0);
            const ready = tableOrders.some((order) => order.status === "Ready");
            const pickedUp = tableOrders.some((order) => order.status === "Picked up");
            const request = openRequests.find((entry) => entry.table === table.number);
            const status = !table.visitId
              ? "Free"
              : table.bill === "settling"
                ? "With cashier"
                : table.bill === "requested"
                  ? "Bill requested"
                  : ready
                    ? "Ready to serve"
                    : pickedUp
                      ? "In delivery"
                      : request
                        ? "Guest request"
                        : "Active";
            const tone: StatusTone = !table.visitId
              ? "neutral"
              : table.bill !== "open" || (request && !ready && !pickedUp)
                ? "warning"
                : ready
                  ? "success"
                  : "info";
            return (
              <Button
                key={table.number}
                variant="outline"
                onClick={() => openTable(table.number)}
                aria-label={`Open Table ${table.number}, ${status}`}
                className="group h-auto min-h-44 w-full flex-col items-stretch justify-start gap-0 rounded-inset p-0 text-left font-normal whitespace-normal hover:border-primary/50 hover:bg-accent/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-3">
                  <h3 className="text-lg font-bold tracking-tight">Table {table.number}</h3>
                  <TableStatus label={status} tone={tone} />
                </div>
                {table.visitId ? (
                  <>
                    <div className="grid flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-5 px-4 py-3">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs/5 font-medium text-muted-foreground">
                          <ReceiptText aria-hidden="true" className="size-3.5" />
                          Running bill
                        </p>
                        <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                          {rupees(total)}
                        </p>
                      </div>
                      <div className="space-y-2 text-xs text-muted-foreground">
                        <p className="flex items-center gap-2">
                          <ClipboardList aria-hidden="true" className="size-3.5 shrink-0" />
                          <span className="tabular-nums">
                            {tableOrders.length} {tableOrders.length === 1 ? "order" : "orders"}
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Users aria-hidden="true" className="size-3.5 shrink-0" />
                          <span className="tabular-nums">
                            {table.guests} {table.guests === 1 ? "guest" : "guests"}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex min-h-12 items-center justify-between gap-3 border-t border-border px-4 text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock3 aria-hidden="true" className="size-3.5" />
                        {table.minutes === 0 ? "Just opened" : `${table.minutes} min`}
                      </span>
                      <span className="flex items-center gap-2 font-semibold text-foreground">
                        View visit
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3.5 transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-1 items-center gap-3 px-4 py-3 text-sm text-muted-foreground">
                      <Users aria-hidden="true" className="size-5 shrink-0" />
                      <p>
                        <span className="font-semibold text-foreground">{table.seats} seats</span>
                        <br />
                        Ready for the next group
                      </p>
                    </div>
                    <span className="flex min-h-12 items-center justify-between border-t border-border px-4 text-xs font-semibold">
                      Start a visit
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3.5 transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </>
                )}
              </Button>
            );
          })}
        </div>
      )}
    </>
  );

  return (
    <div className="mx-auto max-w-400 space-y-(--space-xl) p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="flex items-center gap-2 text-muted-foreground">
          <Info aria-hidden="true" className="size-4 shrink-0" />
          Design preview · Sample visits and actions
        </p>
        <span className="text-xs text-muted-foreground">
          Floor A · <Count value={free} /> tables available
        </span>
      </div>
      {!online && (
        <Notice tone="warning" icon={<WifiOff className="size-4" />} title="Connection lost">
          You can still view your floor. Reconnect to resume actions; your visits and notes stay
          here.
        </Notice>
      )}
      <div className="sr-only" role="status" aria-live="polite">
        {feedback?.message}
      </div>
      {feedback && (
        <Notice tone="success" icon={<Check className="size-4" />}>
          {feedback.message}
        </Notice>
      )}
      <section
        aria-label="Floor summary"
        className="grid grid-cols-2 gap-(--space-xl) xl:grid-cols-4"
      >
        {[
          {
            label: "Active tables",
            count: active,
            detail: `${tables.length} tables on this floor`,
            icon: TableProperties,
            target: "all",
            surface: "border-border bg-muted/45 hover:bg-muted/65",
            iconStyle: "bg-background text-foreground ring-border",
            countStyle: "text-foreground",
          },
          {
            label: "Ready to serve",
            count: readyCount,
            detail: "Waiting for pickup",
            icon: UtensilsCrossed,
            target: "ready",
            surface:
              "border-restaurant-success-ink/20 bg-restaurant-success-soft/55 hover:bg-restaurant-success-soft/75",
            iconStyle:
              "bg-restaurant-success-soft text-restaurant-success-ink ring-restaurant-success-ink/20",
            countStyle: "text-restaurant-success-ink",
          },
          {
            label: "Service requests",
            count: requestCount,
            detail: "Guests waiting for help",
            icon: BellRing,
            target: "requests",
            surface:
              "border-restaurant-warning-ink/20 bg-restaurant-warning-soft/55 hover:bg-restaurant-warning-soft/75",
            iconStyle:
              "bg-restaurant-warning-soft text-restaurant-warning-ink ring-restaurant-warning-ink/20",
            countStyle: "text-restaurant-warning-ink",
          },
          {
            label: "Bills requested",
            count: bills.length,
            detail: "Hand off to cashier",
            icon: ReceiptText,
            target: "bills",
            surface:
              "border-restaurant-info/20 bg-restaurant-info-soft/55 hover:bg-restaurant-info-soft/75",
            iconStyle: "bg-restaurant-info-soft text-restaurant-info ring-restaurant-info/20",
            countStyle: "text-restaurant-info",
          },
        ].map((metric) => (
          <Button
            key={metric.label}
            variant="outline"
            onClick={() => {
              if (metric.target === "ready") readyRef.current?.scrollIntoView({ block: "start" });
              else if (metric.target === "requests")
                requestsRef.current?.scrollIntoView({ block: "start" });
              else goToTables(metric.target as TableFilter);
            }}
            className={`h-auto min-h-28 items-center justify-start gap-4 rounded-card p-4 text-left whitespace-normal sm:p-5 ${metric.surface}`}
            style={{ borderRadius: "var(--radius-card)" }}
          >
            <span
              aria-hidden="true"
              className={`grid size-11 shrink-0 place-items-center rounded-inset ring-1 ${metric.iconStyle}`}
            >
              <metric.icon className="size-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-foreground">{metric.label}</span>
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                {metric.detail}
              </span>
            </div>
            <span className={`text-title shrink-0 font-bold tabular-nums ${metric.countStyle}`}>
              <Count value={metric.count} />
            </span>
          </Button>
        ))}
      </section>
      <div className="grid items-start gap-(--space-xl) xl:grid-cols-4">
        <section
          ref={tablesRef}
          tabIndex={-1}
          className="order-2 min-w-0 scroll-mt-56 xl:order-1 xl:col-span-3 xl:scroll-mt-36"
          style={
            stickyColumn.column === "tables"
              ? { position: "sticky", top: stickyColumn.top }
              : undefined
          }
          aria-labelledby="floor-tables-title"
        >
          <Card
            className="rounded-card ring-border"
            style={{ borderRadius: "var(--radius-card)" }}
          >
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>
                  <h2 id="floor-tables-title" className="text-heading font-bold">
                    Tables & visits
                  </h2>
                </CardTitle>
                <Badge variant="neutral" size="lg">
                  <Count value={active} /> active
                </Badge>
              </div>
              <CardDescription>Find a table and see what your guests need.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs
                value={filter}
                onValueChange={(value) => setFilter(value as TableFilter)}
                className="gap-4"
              >
                <TabsList variant="tonal" size="sm" className="w-full" aria-label="Filter tables">
                  <TabsTrigger value="all">All tables</TabsTrigger>
                  <TabsTrigger value="attention">
                    Needs action
                    <Badge variant="warning" size="sm" className="size-5 rounded-full p-0">
                      <Count value={attentionCount} />
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="free">
                    Free
                    <Badge variant="success" size="sm" className="size-5 rounded-full p-0">
                      <Count value={free} />
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="bills">
                    Bills
                    <Badge variant="warning" size="sm" className="size-5 rounded-full p-0">
                      <Count value={bills.length} />
                    </Badge>
                  </TabsTrigger>
                </TabsList>
                <div className="relative">
                  <label className="sr-only" htmlFor="floor-table-search">
                    Search table or visit
                  </label>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3.5 left-4 size-5 text-muted-foreground"
                  />
                  <Input
                    id="floor-table-search"
                    placeholder="Search table or visit…"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="pr-14 pl-11"
                  />
                  {search && (
                    <Button
                      aria-label="Clear table search"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-0.5 right-1"
                      onClick={() => setSearch("")}
                    >
                      <X aria-hidden="true" className="size-4" />
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground" role="status">
                  <Count value={visibleTables.length} />{" "}
                  {visibleTables.length === 1 ? "table" : "tables"}
                  {filter === "all" ? " on this floor" : " shown"}
                </p>
                {(["all", "attention", "free", "bills"] as const).map((value) => (
                  <TabsContent key={value} value={value}>
                    {renderTables()}
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        </section>
        <aside
          ref={priorityRef}
          aria-label="Priority tasks"
          className="order-1 min-w-0 space-y-(--space-xl) xl:order-2 xl:col-span-1"
          style={
            stickyColumn.column === "tasks"
              ? { position: "sticky", top: stickyColumn.top }
              : undefined
          }
        >
          <section
            ref={readyRef}
            className="scroll-mt-56 xl:scroll-mt-36"
            aria-labelledby="floor-ready-title"
          >
            <PriorityQueueCard
              titleId="floor-ready-title"
              title="Ready to serve"
              description="Oldest first. Pick up, deliver, then mark served."
              itemCount={readyOrders.length}
              emptyMessage="All ready orders have been served. New pickups will appear here."
              viewAllLabel="View all ready orders"
              viewAllBadgeVariant="success"
              badge={
                <Badge variant="success" size="lg">
                  <Count value={readyCount} /> ready
                </Badge>
              }
            >
              <ul className="divide-border divide-y [&>li]:py-5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
                {readyOrders.map((order) => (
                  <li key={order.id}>
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 text-foreground"
                        onClick={() => openTable(order.table)}
                      >
                        Table {order.table}
                      </Button>
                      <span className="text-xs font-semibold tabular-nums">#{order.id}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold">{order.items}</p>
                    {order.note && (
                      <p className="mt-1 text-xs/5 text-muted-foreground">Note: {order.note}</p>
                    )}
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock3 aria-hidden="true" className="size-3.5" />
                      {order.status === "Picked up"
                        ? "In delivery"
                        : `Ready ${order.readyMinutes} min`}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-3 w-full"
                      disabled={!online}
                      aria-label={`${order.status === "Ready" ? "Pick up" : "Mark served"} order ${order.id} for Table ${order.table}`}
                      onClick={() => advanceOrder(order.id)}
                    >
                      {order.status === "Ready" ? "Pick up" : "Mark served"}
                      <Check aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </PriorityQueueCard>
          </section>
          <section
            ref={requestsRef}
            className="scroll-mt-56 xl:scroll-mt-36"
            aria-labelledby="floor-requests-title"
          >
            <PriorityQueueCard
              titleId="floor-requests-title"
              title="Service requests"
              description="Complete once the guest has what they need."
              itemCount={openRequests.length}
              emptyMessage="All guest requests are complete. New requests will appear here."
              viewAllLabel="View all requests"
              viewAllBadgeVariant="warning"
              badge={
                <Badge variant="warning" size="lg">
                  <Count value={requestCount} /> open
                </Badge>
              }
            >
              <ul className="divide-border divide-y [&>li]:py-5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
                {openRequests.map((request) => (
                  <li key={request.id}>
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 text-foreground"
                        onClick={() => openTable(request.table)}
                      >
                        Table {request.table}
                      </Button>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock3 aria-hidden="true" className="size-3.5" />
                        {request.minutes} min
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold">{request.label}</p>
                    <p className="mt-1 text-xs/5 text-muted-foreground">{request.message}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 w-full"
                      disabled={!online}
                      aria-label={`Complete ${request.label} for Table ${request.table}`}
                      onClick={() => completeRequest(request.id)}
                    >
                      Complete request <Check aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </PriorityQueueCard>
          </section>
          <section aria-labelledby="floor-bills-title">
            <PriorityQueueCard
              titleId="floor-bills-title"
              title="Bill handoff"
              description="Confirm with the guest, then send to cashier."
              itemCount={bills.length}
              emptyMessage="No bills waiting for handoff."
              viewAllLabel="View all bills"
              viewAllBadgeVariant="warning"
              badge={
                <Badge variant="warning" size="lg">
                  <Count value={bills.length} /> waiting
                </Badge>
              }
            >
              <ul className="divide-border divide-y [&>li]:py-5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
                {bills.map((table) => (
                  <li key={table.number}>
                    <p className="text-sm font-semibold">Table {table.number}</p>
                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                      {rupees(
                        orders
                          .filter((order) => order.table === table.number)
                          .reduce((sum, order) => sum + order.total, 0),
                      )}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 w-full"
                      onClick={() => openTable(table.number)}
                    >
                      Review bill <ArrowRight aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="mt-6 flex gap-2 text-xs/5 text-muted-foreground">
                <ReceiptText aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Payment and visit closure stay with cashier.
              </p>
            </PriorityQueueCard>
          </section>
        </aside>
      </div>
      <p className="flex items-center gap-2 text-xs/5 text-muted-foreground">
        <ClipboardList aria-hidden="true" className="size-4 shrink-0" />
        Preview changes last until this page is reloaded.
      </p>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent
          className="max-w-xl"
          finalFocus={() =>
            returnFocus.current?.isConnected ? returnFocus.current : tablesRef.current
          }
        >
          {selectedTable && <VisitDetail key={selectedTable.number} table={selectedTable} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
