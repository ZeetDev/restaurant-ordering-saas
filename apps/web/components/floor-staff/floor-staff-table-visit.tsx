"use client";

import { useRef, useState } from "react";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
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
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { Textarea } from "@workspace/ui/components/m3e/textarea";

import { billableOrderTotal, isBillableOrder } from "@/lib/order-pricing";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { PreviewReference } from "@/components/preview-reference";
import Link from "@/components/service/operation-navigation";

import { type FloorOrder, type FloorTable } from "@/data/static/floor-staff-dashboard";

import { FloorActivityBadge } from "./floor-staff-activity";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import { FloorStaffRequestComposer } from "./floor-staff-request-composer";
import {
  FloorCount,
  FloorEmpty,
  FloorMoney,
  FloorOrderItems,
  FloorOrderStatus,
  FloorPreviewNotice,
} from "./floor-staff-service-shared";
import styles from "./floor-staff-table-visit.module.css";

function VisitOrder({ order }: { order: FloorOrder }) {
  const { advanceOrder, online } = useFloorStaffPreview();
  const { acknowledge } = useActivity();
  const orderRef = useRef<HTMLElement>(null);
  const actionable = order.status === "Ready" || order.status === "Picked up";
  return (
    <ActivityRecord ids={[`order:${order.id}`]}>
      <article
        ref={orderRef}
        tabIndex={-1}
        className={`${styles.order} focus-visible:outline-2 focus-visible:outline-ring`}
        aria-label={`Order ${order.id}`}
      >
        <div className={styles.orderHeader}>
          <h3 className="flex flex-wrap items-center gap-2 text-base font-bold tabular-nums">
            #<PreviewReference id={order.id} />
            <FloorActivityBadge id={`order:${order.id}`} interactive></FloorActivityBadge>
          </h3>
          <FloorOrderStatus status={order.status} />
        </div>
        <div className={styles.orderItems}>
          <FloorOrderItems items={order.items} lines={order.customerOrder?.lines} />
          {order.note && (
            <p className={styles.kitchenNote}>
              <Icon name="info" aria-hidden="true" className="mt-1 size-4 shrink-0" />
              <span>
                <span className="font-semibold">Kitchen note: </span>
                {order.note}
              </span>
            </p>
          )}
        </div>
        <div className={styles.orderFooter}>
          <div>
            <p className={styles.amount}>
              <FloorMoney value={order.total} />
            </p>
            <p className={styles.orderTiming}>
              {order.status === "Ready" && (
                <Icon name="schedule" aria-hidden="true" className="size-3.5 shrink-0" />
              )}
              {order.status === "Ready"
                ? `Ready ${order.readyMinutes} min ago`
                : order.status === "Picked up"
                  ? "On the way to the table"
                  : order.status === "Served"
                    ? "Delivered to table"
                    : "Waiting for kitchen"}
            </p>
          </div>
          {actionable ? (
            <Button
              disabled={!online}
              onClick={() => {
                acknowledge([`order:${order.id}`]);
                advanceOrder(order.id);
              }}
              aria-label={`${order.status === "Ready" ? "Pick up" : "Mark served"} order ${order.id}`}
              variant={"outline"}
            >
              {order.status === "Ready" ? (
                <Icon name="room_service" aria-hidden="true" />
              ) : (
                <Icon name="done_all" aria-hidden="true" />
              )}
              {order.status === "Ready" ? "Pick up order" : "Mark served"}
            </Button>
          ) : order.status === "Served" ? (
            <span className={styles.served}>
              <Icon name="done_all" aria-hidden="true" className="size-4" />
              Served
            </span>
          ) : null}
        </div>
      </article>
      {["New", "Accepted", "Preparing"].includes(order.status) && (
        <div className="mx-5 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-muted p-4">
          <p className="min-w-0 flex-1 text-xs/5 text-muted-foreground">
            Kitchen manages acceptance and preparation. This order updates here when Kitchen marks
            it ready.
          </p>
          <Button
            nativeButton={false}
            render={<Link href={`/kitchen/orders/${encodeURIComponent(order.id)}`} />}
            variant={"outline"}
          >
            View in Kitchen
            <Icon name="arrow_forward" aria-hidden="true" />
          </Button>
        </div>
      )}
    </ActivityRecord>
  );
}

export function FloorStaffTableVisit({ tableNumber }: { tableNumber: number }) {
  const { tables } = useFloorStaffPreview();
  const table = tables.find((entry) => entry.number === tableNumber);
  if (!table)
    return (
      <FloorEmpty title="Table not found">
        Return to the dashboard to select a table.
        <Button
          render={<Link href="/floor-staff" />}
          nativeButton={false}
          role="link"
          variant={"outline"}
        >
          View dashboard
        </Button>
      </FloorEmpty>
    );
  return <TableVisit key={table.number} table={table} />;
}

function TableVisit({ table }: { table: FloorTable }) {
  const { acknowledge } = useActivity();
  const {
    orders,
    requests,
    online,
    saveNote,
    startVisit,
    completeRequest,
    handoffBill,
    handoffIssue,
    cancelBillRequest,
    noteDrafts,
    setNoteDraft,
    setManualOrderTable,
  } = useFloorStaffPreview();
  const [tab, setTab] = useState("orders");
  const [confirmBill, setConfirmBill] = useState(false);
  const [confirmReopen, setConfirmReopen] = useState(false);
  const guestRule = useRestaurantPreview().adminSetupDrafts.rules.value.guestCount;
  const [guests, setGuests] = useState(
    guestRule === "table-seats" ? String(table.seats) : String(Math.min(2, table.seats)),
  );
  const [handoffError, setHandoffError] = useState("");
  const note = noteDrafts[table.number] ?? table.note;
  const tableOrders = orders.filter((order) => order.table === table.number);
  const billableOrders = tableOrders.filter(isBillableOrder);
  const tableRequests = requests.filter((request) => request.table === table.number);
  const openRequests = tableRequests.filter((request) => !request.completed);
  const total = billableOrderTotal(tableOrders);
  const unserved = tableOrders.filter(
    (order) => !["Served", "Rejected"].includes(order.status),
  ).length;
  const ready = tableOrders.filter((order) => order.status === "Ready").length;
  const served = tableOrders.filter((order) => order.status === "Served").length;
  const invalidGuests =
    !Number.isInteger(Number(guests)) || Number(guests) < 1 || Number(guests) > table.seats;
  const locked = table.bill === "settling";
  const foodLocked = table.bill !== "open";
  const blocker = handoffIssue(table.number);

  useActivityOpened(
    [
      `visit:${table.number}`,
      `note:${table.number}`,
      `bill:${table.number}`,
      ...(tab === "orders"
        ? tableOrders.map((order) => `order:${order.id}`)
        : tableRequests.map((request) => `request:${request.id}`)),
    ],
    `${table.visitId}:${tab}`,
  );

  return (
    <div className={`${styles.surface} p-5 sm:p-6 lg:p-8`}>
      <Button
        render={<Link href="/floor-staff" />}
        nativeButton={false}
        role="link"
        variant={"ghost"}
      >
        <Icon name="arrow_back" aria-hidden="true" />
        Floor service
      </Button>
      <FloorPreviewNotice />
      <ActivityRecord ids={[`visit:${table.number}`]}>
        <div className={styles.heading}>
          <div className={styles.identity}>
            <span className={styles.tableNumber} aria-hidden="true">
              {table.number}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-headline-small font-bold">Table {table.number}</h2>
                <FloorActivityBadge id={`visit:${table.number}`} interactive></FloorActivityBadge>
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
                    !table.visitId
                      ? "neutral"
                      : locked || table.bill === "requested"
                        ? "warning"
                        : "info",
                  )}
                >
                  <Icon name="table_restaurant" aria-hidden="true" className="size-3.5" />
                  {!table.visitId
                    ? "Free table"
                    : locked
                      ? "With cashier"
                      : table.bill === "requested"
                        ? "Bill requested"
                        : "Active visit"}
                </Badge>
              </div>
              <div className={styles.metadata}>
                <span>Floor A</span>
                <span className="flex items-center gap-1.5">
                  <Icon name="group" aria-hidden="true" className="size-4" />
                  {table.visitId ? `${table.guests} guests` : `${table.seats} seats`}
                </span>
                {table.visitId && (
                  <>
                    <span className="flex items-center gap-1.5">
                      <Icon name="schedule" aria-hidden="true" className="size-4" />
                      {table.minutes === 0 ? "Just opened" : `${table.minutes} min`}
                    </span>
                    <span className="tabular-nums">{table.visitId}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          {table.visitId &&
            (foodLocked ? (
              <Button
                disabled
                title="The final bill was requested. New food orders are locked."
                variant={"outline"}
              >
                <Icon name="lock" aria-hidden="true" />
                Ordering locked
              </Button>
            ) : (
              <Button
                render={<Link href="/floor-staff/manual-order" />}
                nativeButton={false}
                role="link"
                onClick={() => setManualOrderTable(table.number)}
                variant={"outline"}
              >
                <Icon name="add" aria-hidden="true" />
                Add manual order
              </Button>
            ))}
        </div>
      </ActivityRecord>
      {!table.visitId ? (
        <Card>
          <CardHeader>
            <CardTitle>
              <h3 className="text-title-large font-bold">Welcome the next guests</h3>
            </CardTitle>
            <CardDescription>
              Start a visit before adding any food orders to this table.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!invalidGuests) startVisit(table.number, Number(guests));
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="new-visit-guests" className="text-sm font-semibold">
                  Number of guests
                </label>
                <Input
                  id="new-visit-guests"
                  type="number"
                  min={1}
                  max={table.seats}
                  value={guests}
                  onChange={(event) => setGuests(event.target.value)}
                  aria-invalid={invalidGuests}
                  aria-describedby="guest-help"
                ></Input>
                <p
                  id="guest-help"
                  className={`mt-2 text-sm ${invalidGuests ? "text-on-error-container" : "text-muted-foreground"}`}
                >
                  Enter 1–{table.seats} guests.
                </p>
              </div>
              <Button type="submit" disabled={!online || invalidGuests}>
                Start preview visit
                <Icon name="arrow_forward" aria-hidden="true" />
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className={styles.summary}>
            <p className={styles.summaryMain}>
              {locked ? (
                <Icon name="lock" aria-hidden="true" className="size-4 text-muted-foreground" />
              ) : ready > 0 ? (
                <Icon
                  name="room_service"
                  aria-hidden="true"
                  className="size-4 text-on-secondary-container"
                />
              ) : (
                <Icon name="done_all" aria-hidden="true" className="size-4 text-primary" />
              )}
              {locked ? (
                "Bill handed to cashier"
              ) : ready > 0 ? (
                <>
                  <FloorCount value={ready} /> {ready === 1 ? "order ready" : "orders ready"} to
                  pick up
                </>
              ) : unserved > 0 ? (
                "Service in progress"
              ) : tableOrders.length ? (
                "All orders served"
              ) : (
                "Ready for the first order"
              )}
            </p>
            <div className={styles.summaryCounts}>
              <span>
                <FloorCount value={served} /> of <FloorCount value={tableOrders.length} /> orders
                served
              </span>
              <span>
                <Icon name="notifications_active" aria-hidden="true" className="size-4" />
                <FloorCount value={openRequests.length} /> open requests
              </span>
            </div>
          </div>
          {locked && (
            <NativeM3Alert variant={"info"} role={"status"}>
              {<Icon name="lock" className="size-4" />}
              <NativeM3AlertTitle>{"Bill with cashier · ordering locked"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Cashier will settle payment and close this visit. Guest service requests can still
                be completed.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {table.bill === "requested" && (
            <NativeM3Alert variant={"info"} role={"status"}>
              <NativeM3AlertTitle>
                {"Final bill requested · food ordering locked"}
              </NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Finish preparing and serving existing orders, then hand the bill to Cashier. Guest
                service remains available.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <div className={styles.layout}>
            <div className={styles.ledger}>
              <Tabs value={tab} onValueChange={setTab}>
                <div className={styles.tabs}>
                  <TabsList aria-label="Visit details" variant={"segmented"}>
                    <TabsTrigger value="orders">
                      <Icon name="receipt_long" aria-hidden="true" />
                      Orders
                      <FloorCount value={tableOrders.length} />
                      <FloorActivityBadge
                        group={`table-orders:${table.number}`}
                      ></FloorActivityBadge>
                    </TabsTrigger>
                    <TabsTrigger value="requests">
                      <Icon name="notifications_active" aria-hidden="true" />
                      Guest requests
                      <FloorCount value={openRequests.length} />
                      <FloorActivityBadge
                        group={`table-requests:${table.number}`}
                      ></FloorActivityBadge>
                    </TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="orders">
                  <div className={styles.ledgerContext}>
                    <span>Orders in this visit</span>
                    <span>Kitchen → table service</span>
                  </div>
                  {tableOrders.length ? (
                    <ul className={styles.records} aria-label="Visit orders">
                      {tableOrders.map((order) => (
                        <li key={order.id}>
                          <VisitOrder order={order} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className={styles.records}>
                      <FloorEmpty title="No orders in this visit">
                        Orders will appear here when guests place them. This table is ready for
                        guest ordering.
                      </FloorEmpty>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="requests">
                  <div className="pt-4">
                    <FloorStaffRequestComposer tableNumber={table.number} />
                  </div>
                  <div className={styles.ledgerContext}>
                    <span>Guest service · separate from food orders</span>
                    <span>Open & completed</span>
                  </div>
                  {tableRequests.length ? (
                    <ul className={styles.records} aria-label="Visit guest requests">
                      {tableRequests.map((request) => (
                        <li key={request.id}>
                          <ActivityRecord ids={[`request:${request.id}`]}>
                            <div className={styles.request}>
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <h4 className="flex items-center gap-2 text-sm font-semibold">
                                  <Icon
                                    name="notifications_active"
                                    aria-hidden="true"
                                    className="size-4"
                                  />
                                  {request.label}
                                  <FloorActivityBadge
                                    id={`request:${request.id}`}
                                    interactive
                                  ></FloorActivityBadge>
                                </h4>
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
                                            : "default")(request.completed ? "success" : "warning")}
                                >
                                  {request.completed ? (
                                    <Icon name="check" aria-hidden="true" className="size-3.5" />
                                  ) : (
                                    <Icon
                                      name="notifications_active"
                                      aria-hidden="true"
                                      className="size-3.5"
                                    />
                                  )}
                                  {request.completed ? "Completed" : "Open"}
                                </Badge>
                              </div>
                              <p className={styles.requestMessage}>{request.message}</p>
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <span className="text-xs text-muted-foreground">
                                  {request.id} · Requested {request.minutes} min ago
                                </span>
                                {!request.completed && (
                                  <Button
                                    disabled={!online}
                                    onClick={() => {
                                      acknowledge([`request:${request.id}`]);
                                      completeRequest(request.id);
                                    }}
                                    aria-label={`Complete request: ${request.label}`}
                                    variant={"outline"}
                                  >
                                    <Icon name="check" aria-hidden="true" />
                                    Complete request
                                  </Button>
                                )}
                              </div>
                            </div>
                          </ActivityRecord>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className={styles.records}>
                      <FloorEmpty title="No guest requests">
                        Requests for help, cutlery, or table service will appear here separately
                        from food orders.
                      </FloorEmpty>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
            <aside aria-label="Visit bill and note" className={styles.sidebar}>
              <section className={styles.bill} aria-labelledby="running-bill-heading">
                <ActivityRecord ids={[`bill:${table.number}`]}>
                  <div className={styles.billHeading}>
                    <h3
                      id="running-bill-heading"
                      tabIndex={-1}
                      className="flex flex-wrap items-center gap-2 text-title-large font-bold"
                    >
                      <Icon
                        name="receipt_long"
                        aria-hidden="true"
                        className="size-5 text-muted-foreground"
                      />
                      Running bill
                      <FloorActivityBadge
                        id={`bill:${table.number}`}
                        interactive
                      ></FloorActivityBadge>
                    </h3>
                    <p className="mt-2 text-sm/6 text-muted-foreground">
                      {locked
                        ? "With cashier. Ordering is locked."
                        : table.bill === "requested"
                          ? "Guest requested the bill."
                          : "All accepted orders in this visit."}
                    </p>
                  </div>
                </ActivityRecord>
                <dl className={styles.billLines}>
                  {billableOrders.map((order) => (
                    <div key={order.id} className={styles.billLine}>
                      <dt className="text-muted-foreground">
                        #<PreviewReference id={order.id} />
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        <FloorMoney value={order.total} />
                      </dd>
                    </div>
                  ))}
                  {!billableOrders.length && (
                    <div className={styles.billLine}>
                      <dt className="text-muted-foreground">No accepted orders yet</dt>
                      <dd>—</dd>
                    </div>
                  )}
                  <div className={styles.total}>
                    <dt className="font-semibold">Visit total</dt>
                    <dd className={styles.totalAmount}>
                      <FloorMoney value={total} />
                    </dd>
                  </div>
                </dl>
                <p className="text-xs/5 text-muted-foreground">
                  Sample bill totals · design preview
                </p>
                <div className={styles.handoff}>
                  {locked ? (
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <Icon name="lock" aria-hidden="true" className="size-4" />
                      Handed to cashier
                    </p>
                  ) : (
                    <>
                      <Button
                        disabled={!online || !!blocker}
                        aria-describedby="bill-handoff-help"
                        onClick={() => {
                          acknowledge([`bill:${table.number}`]);
                          setHandoffError("");
                          setConfirmBill(true);
                        }}
                      >
                        Hand bill to cashier
                        <Icon name="arrow_forward" aria-hidden="true" />
                      </Button>
                      <p id="bill-handoff-help" className="mt-3 text-sm/6 text-muted-foreground">
                        {!online ? (
                          "Reconnect before handing off the bill."
                        ) : blocker ? (
                          blocker.message
                        ) : unserved > 0 ? (
                          <>
                            <FloorCount value={unserved} />{" "}
                            {unserved === 1 ? "order still needs" : "orders still need"} to be
                            served before handoff.
                          </>
                        ) : !tableOrders.length ? (
                          "No food orders yet. Cashier can close this unused visit without recording a payment."
                        ) : (
                          "Confirm with the guest before handing off. New ordering will be locked."
                        )}
                      </p>
                      {blocker && (
                        <Button
                          nativeButton={false}
                          render={<Link href={blocker.href} />}
                          variant={"outline"}
                        >
                          {blocker.action}
                        </Button>
                      )}
                    </>
                  )}
                </div>
                {table.bill === "requested" && (
                  <Button
                    disabled={!online}
                    onClick={() => {
                      setHandoffError("");
                      setConfirmReopen(true);
                    }}
                    variant={"outline"}
                  >
                    Cancel bill request & reopen ordering
                  </Button>
                )}
                {!tableOrders.length && (
                  <Button
                    nativeButton={false}
                    render={
                      <Link
                        href={`/cashier/unpaid-visits?visit=${encodeURIComponent(`bill:${table.visitId}`)}`}
                      />
                    }
                    variant={"outline"}
                  >
                    Ask Cashier to close unused visit
                  </Button>
                )}
                <p className={styles.roleNote}>
                  <Icon name="lock" aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  Cashier handles payment and closes the visit.
                </p>
              </section>
              <ActivityRecord ids={[`note:${table.number}`]}>
                <section className={styles.note} aria-labelledby="visit-note-heading">
                  <h3
                    id="visit-note-heading"
                    className="flex flex-wrap items-center gap-2 text-base font-bold"
                  >
                    <Icon name="note" aria-hidden="true" className="size-5 text-muted-foreground" />
                    Visit note
                    <FloorActivityBadge
                      id={`note:${table.number}`}
                      interactive
                    ></FloorActivityBadge>
                  </h3>
                  <p className="mt-2 mb-4 text-sm/6 text-muted-foreground">
                    Keep the next person looking after this table informed.
                  </p>
                  <label htmlFor="table-visit-note" className="sr-only">
                    Visit note for Table {table.number}
                  </label>
                  <Textarea
                    id="table-visit-note"
                    value={note}
                    onChange={(event) => setNoteDraft(table.number, event.target.value)}
                    maxLength={500}
                    placeholder="Guest preferences, allergies, or a service handoff…"
                    aria-describedby="table-note-help"
                  ></Textarea>
                  <div className={styles.noteFooter}>
                    <p id="table-note-help" className="text-xs/5 text-muted-foreground">
                      For the floor team · <FloorCount value={note.length} />
                      /500 characters
                    </p>
                    <Button
                      disabled={!online || note.trim() === table.note}
                      onClick={() => {
                        acknowledge([`note:${table.number}`]);
                        saveNote(table.number, note.trim());
                      }}
                      variant={"outline"}
                    >
                      Save note
                      <Icon name="check" aria-hidden="true" />
                    </Button>
                  </div>
                </section>
              </ActivityRecord>
            </aside>
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
        <span>Design preview · sample visits and actions</span>
        <Button
          render={<Link href={`/floor-staff/design-states?table=${table.number}`} />}
          nativeButton={false}
          role="link"
          variant={"link"}
        >
          Preview other order outcomes
          <Icon name="arrow_forward" aria-hidden="true" />
        </Button>
      </div>
      <Dialog open={confirmReopen} onOpenChange={setConfirmReopen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Table {table.number}’s bill request?</DialogTitle>
            <DialogDescription>
              Confirm the guest wants to order more. This reopens food ordering for the same visit;
              existing orders and notes stay unchanged. Cashier must handle a bill already handed
              over.
            </DialogDescription>
          </DialogHeader>
          {handoffError && (
            <NativeM3Alert variant={"destructive"} role={"alert"}>
              <NativeM3AlertDescription>{handoffError}</NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <DialogFooter>
            <Button onClick={() => setConfirmReopen(false)} variant={"outline"}>
              Keep bill request
            </Button>
            <Button
              disabled={!online || table.bill !== "requested"}
              onClick={() => {
                acknowledge([`bill:${table.number}`]);
                const message = cancelBillRequest(table.number);
                setHandoffError(message ?? "");
                if (!message) {
                  setConfirmReopen(false);
                  window.requestAnimationFrame(() =>
                    document.getElementById("running-bill-heading")?.focus(),
                  );
                }
              }}
            >
              Confirm & reopen ordering
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={confirmBill} onOpenChange={setConfirmBill}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hand off Table {table.number} bill?</DialogTitle>
            <DialogDescription>
              Confirm the guest is ready to settle. Cashier will handle payment and close the visit.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md bg-muted p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">Visit total</span>
              <span className="text-headline-small font-bold tabular-nums">
                <FloorMoney value={total} />
              </span>
            </div>
            <p className="mt-4 flex gap-2 text-sm/6 text-muted-foreground">
              <Icon name="lock" aria-hidden="true" className="mt-1 size-4 shrink-0" />
              New food ordering will be locked. Guest service can continue.
            </p>
          </div>
          {!online && (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              <NativeM3AlertDescription>
                Reconnect before handing off the bill.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {blocker && (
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
          {handoffError && (
            <NativeM3Alert variant={"destructive"} role={"alert"}>
              <NativeM3AlertDescription>{handoffError}</NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          <DialogFooter>
            <Button onClick={() => setConfirmBill(false)} variant={"outline"}>
              Keep visit open
            </Button>
            <Button
              disabled={!online || !!blocker || locked}
              onClick={() => {
                const message = handoffBill(table.number);
                setHandoffError(message ?? "");
                if (!message) setConfirmBill(false);
              }}
            >
              Confirm handoff
              <Icon name="arrow_forward" aria-hidden="true" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
