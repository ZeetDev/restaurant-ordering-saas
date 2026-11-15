"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { useActivity } from "@workspace/ui/behavior/activity";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/m3e/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
// @icons notifications_active receipt_long skillet table_restaurant
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { Textarea } from "@workspace/ui/components/m3e/textarea";
import { formatMoney } from "@workspace/ui/lib/currency";

import { billableOrderTotal } from "@/lib/order-pricing";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { useFloorStaffPreview } from "@/components/floor-staff/floor-staff-preview-provider";
import { FloorOrderItems } from "@/components/floor-staff/floor-staff-service-shared";
import { FloorStaffTableCard } from "@/components/floor-staff/floor-staff-table-card";
import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";
import { useOperationHref } from "@/components/service/operation-navigation";

import { floorBillHandoffImage } from "@/data/static/floor-staff";
import { type FloorTable } from "@/data/static/floor-staff-dashboard";

import { FloorActivityBadge } from "./floor-staff-activity";

const rupees = formatMoney;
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
                : "default")(tone)}
    >
      {label}
    </Badge>
  );
}

function EmptyQueue({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 rounded-md bg-muted px-4 py-5 text-sm/6 text-muted-foreground">
      <Icon name="done_all" aria-hidden="true" className="size-5 shrink-0" />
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
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>
            <h2 id={titleId} className="text-title-large font-bold">
              {title}
            </h2>
          </CardTitle>
          {badge}
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {itemCount === 0 ? (
          <div style={{ padding: "var(--card-spacing)" }}>
            <EmptyQueue>{emptyMessage}</EmptyQueue>
          </div>
        ) : (
          <div
            id={`${titleId}-items`}
            role="region"
            aria-label={`${title} items`}
            className={expanded ? undefined : "[&>ul>li:nth-child(n+2)]:hidden"}
            style={{
              paddingInline: "var(--card-spacing)",
              paddingTop: "var2",
              paddingBottom: "var(--card-spacing)",
            }}
          >
            {children}
          </div>
        )}
        {itemCount > 1 && (
          <div className="border-t border-border px-(--card-spacing) py-2">
            <Button
              aria-expanded={expanded}
              aria-controls={`${titleId}-items`}
              onClick={() => setExpanded((current) => !current)}
              variant={"link"}
            >
              <span>{expanded ? "Hide all" : viewAllLabel}</span>
              <Icon
                name="arrow_forward"
                aria-hidden="true"
                className={expanded ? "-rotate-90" : "rotate-90"}
              />
              {!expanded && (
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
                            : "default")(viewAllBadgeVariant)}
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
  const router = useRouter();
  const operationHref = useOperationHref();
  const { acknowledge } = useActivity();
  const {
    orders,
    requests,
    online,
    advanceOrder,
    completeRequest,
    feedback,
    handoffBill,
    handoffIssue,
    saveNote,
    startVisit,
    noteDrafts,
    setNoteDraft,
  } = useFloorStaffPreview();
  const [confirmBill, setConfirmBill] = useState(false);
  const [handoffError, setHandoffError] = useState("");
  const note = noteDrafts[table.number] ?? table.note;
  const guestRule = useRestaurantPreview().adminSetupDrafts.rules.value.guestCount;
  const [guests, setGuests] = useState(
    guestRule === "table-seats" ? String(table.seats) : String(Math.min(2, table.seats)),
  );
  const tableOrders = orders.filter((order) => order.table === table.number);
  const tableRequests = requests.filter(
    (request) => request.table === table.number && !request.completed,
  );
  const total = billableOrderTotal(tableOrders);
  const unserved = tableOrders.some((order) => !["Served", "Rejected"].includes(order.status));
  const guestCount = Number(guests);
  const invalidGuests = !Number.isInteger(guestCount) || guestCount < 1 || guestCount > table.seats;
  const blocker = handoffIssue(table.number);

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
        <NativeM3Alert variant={"default"} role={"status"}>
          {<Icon name="check" className="size-4" />}
          <NativeM3AlertDescription>{feedback.message}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {!online && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          {<Icon name="wifi_off" className="size-4" />}
          <NativeM3AlertDescription>
            You’re offline. Your visit and draft note are preserved. Reconnect to continue.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {table.visitId && table.bill !== "settling" && blocker && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"Before bill handoff"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            <p>{blocker.message}</p>
            <Button nativeButton={false} render={<Link href={blocker.href} />} variant={"link"}>
              {blocker.action}
            </Button>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {confirmBill ? (
        <>
          <div className="rounded-md bg-muted p-4">
            <p className="flex items-center justify-between gap-3 text-sm">
              Bill total{" "}
              <span className="text-headline-small font-bold tabular-nums">{rupees(total)}</span>
            </p>
            <p className="mt-3 flex gap-2 text-sm/6 text-muted-foreground">
              <Icon name="lock" aria-hidden="true" className="mt-1 size-4 shrink-0" />
              New food ordering will be locked. Guest service can continue.
            </p>
          </div>
          <p className="text-sm/6 text-muted-foreground">
            Design preview: this changes sample visit state only.
          </p>
          {handoffError && (
            <NativeM3Alert variant={"destructive"} role={"alert"}>
              <NativeM3AlertDescription>{handoffError}</NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <DialogFooter>
            <Button onClick={() => setConfirmBill(false)} variant={"outline"}>
              Go back
            </Button>
            <Button
              disabled={!online || !!blocker || table.bill === "settling"}
              onClick={() => {
                const message = handoffBill(table.number);
                setHandoffError(message ?? "");
                if (!message) setConfirmBill(false);
              }}
            >
              Confirm handoff <Icon name="arrow_forward" aria-hidden="true" />
            </Button>
          </DialogFooter>
        </>
      ) : !table.visitId ? (
        <>
          <NativeM3Alert variant={"default"} role={"status"}>
            {<Icon name="table_restaurant" className="size-4" />}
            <NativeM3AlertTitle>
              {table.enabled === false ? "Table disabled" : "No active visit"}
            </NativeM3AlertTitle>
            <NativeM3AlertDescription>
              {table.enabled === false
                ? "An Admin has disabled new visits on this table. Existing visits can still finish service."
                : "Start a visit before adding food orders to this table."}
            </NativeM3AlertDescription>
          </NativeM3Alert>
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
            ></Input>
            <p
              id="visit-guests-help"
              className={`mt-2 text-sm ${invalidGuests ? "text-on-error-container" : "text-muted-foreground"}`}
            >
              Enter 1–{table.seats} guests for this table.
            </p>
          </div>
          <Button
            disabled={!online || invalidGuests || table.enabled === false}
            onClick={() => {
              if (startVisit(table.number, guestCount))
                router.push(operationHref(`/floor-staff/tables/${table.number}`));
            }}
          >
            Start preview visit <Icon name="arrow_forward" aria-hidden="true" />
          </Button>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-muted p-4">
            <div>
              <p className="text-sm text-muted-foreground">Running bill</p>
              <p className="mt-1 text-headline-small font-bold tabular-nums">{rupees(total)}</p>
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
                      <span className="text-sm font-semibold">
                        #<PreviewReference id={order.id} />
                      </span>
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
                          order.status === "Ready"
                            ? "success"
                            : order.status === "Preparing"
                              ? "neutral"
                              : "info",
                        )}
                      >
                        {order.status}
                      </Badge>
                    </div>
                    <FloorOrderItems items={order.items} lines={order.customerOrder?.lines} />
                    {order.note && (
                      <p className="text-xs/5 text-muted-foreground">Note: {order.note}</p>
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold tabular-nums">
                        {rupees(order.total)}
                      </span>
                      {["Ready", "Picked up"].includes(order.status) && (
                        <Button
                          disabled={!online}
                          onClick={() => {
                            acknowledge([`order:${order.id}`]);
                            advanceOrder(order.id);
                          }}
                        >
                          {order.status === "Ready" ? "Pick up" : "Mark served"}
                          <Icon name="check" aria-hidden="true" />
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
                    <div className="flex items-center gap-2.5">
                      <Image
                        src={request.image}
                        alt=""
                        width={36}
                        height={36}
                        sizes="36px"
                        draggable={false}
                        className="size-9 shrink-0 object-contain"
                      />
                      <p className="min-w-0 text-sm">{request.label}</p>
                    </div>
                    <Button
                      disabled={!online}
                      onClick={() => {
                        acknowledge([`request:${request.id}`]);
                        completeRequest(request.id);
                      }}
                      variant={"outline"}
                    >
                      Complete <Icon name="check" aria-hidden="true" />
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
              onChange={(event) => setNoteDraft(table.number, event.target.value)}
              maxLength={500}
              placeholder="Details to help the floor team…"
              aria-describedby="visit-note-help"
            ></Textarea>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p id="visit-note-help" className="text-xs/5 text-muted-foreground">
                For the floor team · up to 500 characters
              </p>
              <Button
                disabled={!online || note.trim() === table.note}
                onClick={() => saveNote(table.number, note.trim())}
                variant={"outline"}
              >
                Save note
              </Button>
            </div>
          </section>
          {table.bill === "settling" ? (
            <NativeM3Alert variant={"info"} role={"status"}>
              {<Icon name="lock" className="size-4" />}
              <NativeM3AlertTitle>{"Bill with cashier"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Ordering is locked. Cashier will settle payment and close this visit.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          ) : (
            <section className="border-t border-border pt-4">
              {unserved && (
                <p id="handoff-help" className="mb-3 text-sm/6 text-muted-foreground">
                  Serve all outstanding orders before handing the bill to cashier.
                </p>
              )}
              <Button
                disabled={!online || !!blocker}
                aria-describedby={unserved ? "handoff-help" : undefined}
                onClick={() => {
                  setHandoffError("");
                  setConfirmBill(true);
                }}
                variant={"outline"}
              >
                <Icon name="receipt_long" aria-hidden="true" />
                {table.bill === "requested" ? "Hand bill to cashier" : "Request bill handoff"}
                <Icon name="arrow_forward" aria-hidden="true" />
              </Button>
            </section>
          )}
        </>
      )}
    </>
  );
}

export function FloorStaffDashboard() {
  const { acknowledge } = useActivity();
  const router = useRouter();
  const operationHref = useOperationHref();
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
  const returnFocus = useRef<HTMLElement | null>(null);
  const openTable = (number: number) => {
    if (tables.some((table) => table.number === number && table.visitId)) {
      router.push(operationHref(`/floor-staff/tables/${number}`));
      return;
    }
    returnFocus.current = document.activeElement as HTMLElement;
    setSelected(number);
  };
  const active = tables.filter((table) => table.visitId).length;
  const free = tables.filter((table) => !table.visitId && table.enabled !== false).length;
  const bills = tables
    .filter((table) => table.bill === "requested")
    .sort((a, b) => (b.billRequestedMinutes ?? 0) - (a.billRequestedMinutes ?? 0));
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
        (filter === "free" && !table.visitId && table.enabled !== false) ||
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
        <div className="rounded-md bg-muted p-6 text-center">
          <Icon
            name="search"
            aria-hidden="true"
            className="mx-auto mb-3 size-6 text-muted-foreground"
          />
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
            onClick={() => {
              setSearch("");
              setFilter("all");
            }}
            variant={"outline"}
          >
            Show all tables
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 min-[1600px]:grid-cols-3 sm:grid-cols-2">
          {visibleTables.map((table) => {
            const tableOrders = orders.filter((order) => order.table === table.number);
            const total = billableOrderTotal(tableOrders);
            const ready = tableOrders.some((order) => order.status === "Ready");
            const pickedUp = tableOrders.some((order) => order.status === "Picked up");
            const request = openRequests.find((entry) => entry.table === table.number);
            const status = !table.visitId
              ? table.enabled === false
                ? "Disabled"
                : "Free"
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
              <FloorStaffTableCard
                key={table.number}
                table={table}
                orderCount={tableOrders.length}
                total={total}
                status={status}
                tone={tone}
                href={table.visitId ? `/floor-staff/tables/${table.number}` : undefined}
                onClick={table.visitId ? undefined : () => openTable(table.number)}
              />
            );
          })}
        </div>
      )}
    </>
  );

  return (
    <div className="mx-auto max-w-400 space-y-6 p-5 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="flex items-center gap-2 text-muted-foreground">
          <Icon name="info" aria-hidden="true" className="size-4 shrink-0" />
          Design preview · Sample visits and actions
        </p>
        <span className="text-xs text-muted-foreground">
          Floor A · <Count value={free} /> tables available
        </span>
      </div>
      {!online && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          {<Icon name="wifi_off" className="size-4" />}
          <NativeM3AlertTitle>{"Connection lost"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            You can still view your floor. Reconnect to resume actions; your visits and notes stay
            here.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="sr-only" role="status" aria-live="polite">
        {feedback?.message}
      </div>
      {feedback && (
        <NativeM3Alert variant={"default"} role={"status"}>
          {<Icon name="check" className="size-4" />}
          <NativeM3AlertDescription>{feedback.message}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <section
        aria-label="Floor summary"
        className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4"
      >
        {[
          {
            label: "Active tables",
            count: active,
            detail: `${tables.length} tables on this floor`,
            icon: "table_restaurant",
            target: "all",
            surface: "border-border bg-muted/45 hover:bg-muted/65",
            iconStyle: "bg-background text-foreground ring-border",
            countStyle: "text-foreground",
          },
          {
            label: "Ready to serve",
            count: readyCount,
            detail: "Waiting for pickup",
            icon: "skillet",
            target: "ready",
            surface:
              "border-on-secondary-container/20 bg-secondary-container/55 hover:bg-secondary-container/75",
            iconStyle:
              "bg-secondary-container text-on-secondary-container ring-on-secondary-container/20",
            countStyle: "text-on-secondary-container",
          },
          {
            label: "Service requests",
            count: requestCount,
            detail: "Guests waiting for help",
            icon: "notifications_active",
            target: "requests",
            surface:
              "border-on-tertiary-container/20 bg-tertiary-container/55 hover:bg-tertiary-container/75",
            iconStyle:
              "bg-tertiary-container text-on-tertiary-container ring-on-tertiary-container/20",
            countStyle: "text-on-tertiary-container",
          },
          {
            label: "Bills requested",
            count: bills.length,
            detail: "Hand off to cashier",
            icon: "receipt_long",
            target: "bills",
            surface:
              "border-secondary/20 bg-secondary-container/55 hover:bg-secondary-container/75",
            iconStyle: "bg-secondary-container text-secondary ring-secondary/20",
            countStyle: "text-secondary",
          },
        ].map((metric) => (
          <Button
            key={metric.label}
            onClick={() => {
              if (metric.target === "ready")
                router.push(operationHref("/floor-staff/ready-to-serve"));
              else if (metric.target === "requests")
                router.push(operationHref("/floor-staff/service-requests"));
              else if (metric.target === "bills")
                router.push(operationHref("/floor-staff/bill-handoff"));
              else goToTables(metric.target as TableFilter);
            }}
            variant={"outline"}
          >
            <span
              aria-hidden="true"
              className={`hidden size-11 shrink-0 place-items-center rounded-md ring-1 sm:grid ${metric.iconStyle}`}
            >
              <Icon name={metric.icon} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                {metric.label}
                <FloorActivityBadge
                  group={
                    metric.target === "ready"
                      ? "ready-to-serve"
                      : metric.target === "requests"
                        ? "service-requests"
                        : metric.target === "bills"
                          ? "bill-handoff"
                          : "dashboard"
                  }
                ></FloorActivityBadge>
              </span>
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                {metric.detail}
              </span>
            </div>
            <span
              className={`shrink-0 text-headline-small font-bold tabular-nums ${metric.countStyle}`}
            >
              <Count value={metric.count} />
            </span>
          </Button>
        ))}
      </section>
      <div className="grid items-start gap-6 xl:grid-cols-4">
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
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>
                  <h2 id="floor-tables-title" className="text-title-large font-bold">
                    Tables & visits
                  </h2>
                </CardTitle>
                <Badge variant={"outline"}>
                  <Count value={active} /> active
                </Badge>
              </div>
              <CardDescription>Find a table and see what your guests need.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={filter} onValueChange={(value) => setFilter(value as TableFilter)}>
                <TabsList aria-label="Filter tables" variant={"segmented"}>
                  <TabsTrigger value="all">All tables</TabsTrigger>
                  <TabsTrigger value="attention">
                    Needs action
                    <Badge variant={"tertiary"}>
                      <Count value={attentionCount} />
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="free">
                    Free
                    <Badge variant={"secondary"}>
                      <Count value={free} />
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="bills">
                    Bills
                    <Badge variant={"tertiary"}>
                      <Count value={bills.length} />
                    </Badge>
                  </TabsTrigger>
                </TabsList>
                <div className="relative">
                  <label className="sr-only" htmlFor="floor-table-search">
                    Search table or visit
                  </label>
                  <Icon
                    name="search"
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3.5 left-4 size-5 text-muted-foreground"
                  />
                  <Input
                    id="floor-table-search"
                    placeholder="Search table or visit…"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  ></Input>
                  {search && (
                    <Button
                      aria-label="Clear table search"
                      onClick={() => setSearch("")}
                      variant={"ghost"}
                      size={"icon"}
                    >
                      <Icon name="close" aria-hidden="true" className="size-4" />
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
          className="order-1 min-w-0 space-y-6 xl:order-2 xl:col-span-1"
          style={
            stickyColumn.column === "tasks"
              ? { position: "sticky", top: stickyColumn.top }
              : undefined
          }
        >
          <section className="scroll-mt-56 xl:scroll-mt-36" aria-labelledby="floor-ready-title">
            <PriorityQueueCard
              titleId="floor-ready-title"
              title="Food delivery"
              description="Oldest first. Pick up, deliver, then mark served."
              itemCount={readyOrders.length}
              emptyMessage="All food has been delivered. New pickups will appear here."
              viewAllLabel="Show all delivery orders"
              viewAllBadgeVariant="success"
              badge={
                <div className="flex flex-wrap gap-2">
                  <Badge variant={"secondary"}>
                    <Count value={readyCount} /> ready
                  </Badge>
                  <Badge variant={"secondary"}>
                    <Count value={readyOrders.length - readyCount} /> in delivery
                  </Badge>
                </div>
              }
            >
              <ul className="divide-y divide-border [&>li]:py-5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
                {readyOrders.map((order) => (
                  <li key={order.id}>
                    <div className="flex items-center justify-between gap-2">
                      <Button onClick={() => openTable(order.table)} variant={"link"}>
                        Table {order.table}
                      </Button>
                      <span className="text-xs font-semibold tabular-nums">
                        #<PreviewReference id={order.id} />
                      </span>
                      <FloorActivityBadge id={`order:${order.id}`} interactive></FloorActivityBadge>
                    </div>
                    <FloorOrderItems
                      items={order.items}
                      lines={order.customerOrder?.lines}
                      className="mt-2"
                    />
                    {order.note && (
                      <p className="mt-1 text-xs/5 text-muted-foreground">Note: {order.note}</p>
                    )}
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Icon name="schedule" aria-hidden="true" className="size-3.5" />
                      {order.status === "Picked up"
                        ? "In delivery"
                        : `Ready ${order.readyMinutes} min`}
                    </p>
                    <Button
                      disabled={!online}
                      aria-label={`${order.status === "Ready" ? "Pick up" : "Mark served"} order ${order.id} for Table ${order.table}`}
                      onClick={() => {
                        acknowledge([`order:${order.id}`]);
                        advanceOrder(order.id);
                      }}
                      variant={"outline"}
                    >
                      {order.status === "Ready" ? "Pick up" : "Mark served"}
                      <Icon name="check" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </PriorityQueueCard>
          </section>
          <section className="scroll-mt-56 xl:scroll-mt-36" aria-labelledby="floor-requests-title">
            <PriorityQueueCard
              titleId="floor-requests-title"
              title="Service requests"
              description="Complete once the guest has what they need."
              itemCount={openRequests.length}
              emptyMessage="All guest requests are complete. New requests will appear here."
              viewAllLabel="Show all requests"
              viewAllBadgeVariant="warning"
              badge={
                <Badge variant={"tertiary"}>
                  <Count value={requestCount} /> open
                </Badge>
              }
            >
              <ul className="divide-y divide-border [&>li]:py-5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
                {openRequests.map((request) => (
                  <li key={request.id}>
                    <div className="flex items-center justify-between gap-2">
                      <Button onClick={() => openTable(request.table)} variant={"link"}>
                        Table {request.table}
                      </Button>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Icon name="schedule" aria-hidden="true" className="size-3.5" />
                        {request.minutes} min
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2.5">
                      <Image
                        src={request.image}
                        alt=""
                        width={36}
                        height={36}
                        sizes="36px"
                        draggable={false}
                        className="size-9 shrink-0 object-contain"
                      />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                          {request.label}{" "}
                          <FloorActivityBadge
                            id={`request:${request.id}`}
                            interactive
                          ></FloorActivityBadge>
                        </p>
                        <p className="mt-1 text-xs/5 text-muted-foreground">{request.message}</p>
                      </div>
                    </div>
                    <Button
                      disabled={!online}
                      aria-label={`Complete ${request.label} for Table ${request.table}`}
                      onClick={() => {
                        acknowledge([`request:${request.id}`]);
                        completeRequest(request.id);
                      }}
                      variant={"outline"}
                    >
                      Complete request <Icon name="check" aria-hidden="true" />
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
              viewAllLabel="Show all bills"
              viewAllBadgeVariant="warning"
              badge={
                <Badge variant={"tertiary"}>
                  <Count value={bills.length} /> waiting
                </Badge>
              }
            >
              <ul className="divide-y divide-border [&>li]:py-5 [&>li:first-child]:pt-0 [&>li:last-child]:pb-0">
                {bills.map((table) => (
                  <li key={table.number}>
                    <div className="flex items-center gap-2.5">
                      <Image
                        src={floorBillHandoffImage}
                        alt=""
                        width={36}
                        height={36}
                        sizes="36px"
                        draggable={false}
                        className="size-9 shrink-0 object-contain"
                      />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                          Table {table.number}{" "}
                          <FloorActivityBadge
                            id={`bill:${table.number}`}
                            interactive
                          ></FloorActivityBadge>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                          {rupees(
                            billableOrderTotal(
                              orders.filter((order) => order.table === table.number),
                            ),
                          )}
                        </p>
                      </div>
                    </div>
                    <Button onClick={() => openTable(table.number)} variant={"outline"}>
                      Review bill <Icon name="arrow_forward" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="mt-6 flex gap-2 text-xs/5 text-muted-foreground">
                <Icon name="receipt_long" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Payment and visit closure stay with cashier.
              </p>
            </PriorityQueueCard>
          </section>
        </aside>
      </div>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent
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
