"use client";

import { useState } from "react";
import Link from "next/link";

import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  ClipboardList,
  Clock3,
  Hash,
  LockKeyhole,
  Plus,
  ReceiptText,
  Search,
  StickyNote,
  TableProperties,
  Users,
} from "lucide-react";

import type { FloorTable } from "@/data/static/floor-staff-dashboard";

import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import {
  FloorCount,
  FloorEmpty,
  FloorOrderRecord,
  FloorPreviewNotice,
  formatFloorMoney,
} from "./floor-staff-service-shared";

export function FloorStaffTables() {
  const { tables, orders } = useFloorStaffPreview();
  const [search, setSearch] = useState("");
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^table\s*/, "");
  const visible = tables.filter(
    (table) =>
      !query ||
      String(table.number).includes(query) ||
      table.visitId?.toLowerCase().includes(query),
  );
  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8">
      <FloorPreviewNotice />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-title font-bold">Tables & visits</h2>
          <p className="mt-1 text-sm/6 text-muted-foreground">
            Open a table to review its orders, guest requests, and running bill.
          </p>
        </div>
        <div className="relative sm:w-72">
          <label className="sr-only" htmlFor="floor-table-search">
            Find table or visit
          </label>
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="floor-table-search"
            className="pl-11"
            placeholder="Find table or visit…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>
      <div role="status" className="text-sm text-muted-foreground">
        <FloorCount value={visible.length} /> tables · Floor A
      </div>
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {visible.map((table) => (
          <Link
            key={table.number}
            href={`/floor-staff/tables/${table.number}`}
            className="group flex h-full flex-col overflow-hidden rounded-card border border-border bg-card outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
                >
                  <TableProperties className="size-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="text-xl font-bold tracking-tight">Table {table.number}</h3>
                  <p className="mt-0.5 text-xs/5 text-muted-foreground">Floor A</p>
                </div>
              </div>
              <Badge
                variant={!table.visitId ? "neutral" : table.bill === "open" ? "info" : "warning"}
              >
                <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                {!table.visitId
                  ? "Free"
                  : table.bill === "settling"
                    ? "With cashier"
                    : table.bill === "requested"
                      ? "Bill requested"
                      : "Active visit"}
              </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-5 py-6 text-sm">
              <div>
                <dt className="flex items-center gap-2 text-xs/5 text-muted-foreground">
                  <Users aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                  {table.visitId ? "Guests" : "Table capacity"}
                </dt>
                <dd className="mt-1 pl-6 text-base font-semibold tabular-nums">
                  <FloorCount value={table.visitId ? table.guests : table.seats} />
                  {!table.visitId && " seats"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-xs/5 text-muted-foreground">
                  <Clock3 aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                  {table.visitId ? "Time at table" : "Availability"}
                </dt>
                <dd className="mt-1 pl-6 text-base font-semibold tabular-nums">
                  {table.visitId ? (
                    table.minutes === 0 ? (
                      "Just seated"
                    ) : (
                      <>
                        <FloorCount value={table.minutes} /> min
                      </>
                    )
                  ) : (
                    "Ready to seat"
                  )}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-xs/5 text-muted-foreground">
                  <Hash aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                  Visit ID
                </dt>
                <dd
                  className={`mt-1 pl-6 text-base wrap-anywhere ${table.visitId ? "font-semibold tabular-nums" : "text-muted-foreground"}`}
                >
                  {table.visitId ?? "No active visit"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-xs/5 text-muted-foreground">
                  <ClipboardList
                    aria-hidden="true"
                    className="size-4 shrink-0"
                    strokeWidth={1.75}
                  />
                  Orders
                </dt>
                <dd className="mt-1 pl-6 text-base font-semibold tabular-nums">
                  <FloorCount
                    value={orders.filter((order) => order.table === table.number).length}
                  />
                </dd>
              </div>
            </dl>
            <div className="mt-auto flex min-h-24 flex-wrap items-center justify-between gap-4 border-t border-border bg-muted/35 px-5 py-4">
              {table.visitId ? (
                <>
                  <div>
                    <p className="text-xs/5 text-muted-foreground">Running bill</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                      {formatFloorMoney(
                        orders
                          .filter((order) => order.table === table.number)
                          .reduce((sum, order) => sum + order.total, 0),
                      )}
                    </p>
                  </div>
                  <span
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "group-hover:border-primary/40 group-hover:bg-accent",
                    })}
                  >
                    View visit <ArrowRight aria-hidden="true" className="size-4" />
                  </span>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">Ready for guests</p>
                  <span
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "group-hover:border-primary/40 group-hover:bg-accent",
                    })}
                  >
                    Start a visit <ArrowRight aria-hidden="true" className="size-4" />
                  </span>
                </>
              )}
            </div>
          </Link>
        ))}
      </div>
      {!visible.length && (
        <FloorEmpty title="No tables found">
          Try a different table number or visit ID.
          <Button variant="outline" className="mt-4" onClick={() => setSearch("")}>
            Clear search
          </Button>
        </FloorEmpty>
      )}
    </div>
  );
}

export function FloorStaffTableVisit({ tableNumber }: { tableNumber: number }) {
  const { tables } = useFloorStaffPreview();
  const table = tables.find((entry) => entry.number === tableNumber);
  if (!table)
    return (
      <FloorEmpty title="Table not found">
        Return to Tables & visits to select a table.
        <Button
          render={<Link href="/floor-staff/tables" />}
          nativeButton={false}
          role="link"
          variant="outline"
          className="mt-4"
        >
          View tables
        </Button>
      </FloorEmpty>
    );
  return <TableVisit key={table.number} table={table} />;
}

function TableVisit({ table }: { table: FloorTable }) {
  const {
    orders,
    requests,
    online,
    saveNote,
    startVisit,
    completeRequest,
    handoffBill,
    noteDrafts,
    setNoteDraft,
  } = useFloorStaffPreview();
  const [tab, setTab] = useState("orders");
  const [confirmBill, setConfirmBill] = useState(false);
  const [guests, setGuests] = useState("2");
  const [handoffError, setHandoffError] = useState("");
  const note = noteDrafts[table.number] ?? table.note;
  const tableOrders = orders.filter((order) => order.table === table.number);
  const tableRequests = requests.filter((request) => request.table === table.number);
  const openRequests = tableRequests.filter((request) => !request.completed);
  const total = tableOrders.reduce((sum, order) => sum + order.total, 0);
  const unserved = tableOrders.filter((order) => order.status !== "Served").length;
  const invalidGuests =
    !Number.isInteger(Number(guests)) || Number(guests) < 1 || Number(guests) > table.seats;
  const locked = table.bill === "settling";

  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8">
      <Button
        render={<Link href="/floor-staff/tables" />}
        nativeButton={false}
        role="link"
        variant="ghost"
        size="sm"
        className="-ml-3"
      >
        <ArrowLeft aria-hidden="true" />
        Tables & visits
      </Button>
      <FloorPreviewNotice />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-title font-bold">Table {table.number}</h2>
            <Badge
              size="lg"
              variant={
                !table.visitId
                  ? "neutral"
                  : locked || table.bill === "requested"
                    ? "warning"
                    : "info"
              }
            >
              <TableProperties aria-hidden="true" className="size-3.5" />
              {!table.visitId
                ? "Free table"
                : locked
                  ? "With cashier"
                  : table.bill === "requested"
                    ? "Bill requested"
                    : "Active visit"}
            </Badge>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span>Floor A</span>
            <span className="flex items-center gap-1.5">
              <Users aria-hidden="true" className="size-4" />
              {table.visitId ? `${table.guests} guests` : `${table.seats} seats`}
            </span>
            {table.visitId && (
              <>
                <span className="flex items-center gap-1.5">
                  <Clock3 aria-hidden="true" className="size-4" />
                  {table.minutes === 0 ? "Just opened" : `${table.minutes} min`}
                </span>
                <span className="tabular-nums">{table.visitId}</span>
              </>
            )}
          </div>
        </div>
        {table.visitId && (
          <Button
            variant="outline"
            disabled
            title={
              locked
                ? "Ordering is locked while cashier settles the bill"
                : "Manual Order is the next screen to be designed"
            }
          >
            <Plus aria-hidden="true" />
            Add manual order
          </Button>
        )}
      </div>
      {!table.visitId ? (
        <Card className="max-w-xl rounded-card ring-border">
          <CardHeader>
            <CardTitle>
              <h3 className="text-heading font-bold">Welcome the next guests</h3>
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
                  className="mt-2"
                />
                <p
                  id="guest-help"
                  className={`mt-2 text-sm ${invalidGuests ? "text-restaurant-error-ink" : "text-muted-foreground"}`}
                >
                  Enter 1–{table.seats} guests.
                </p>
              </div>
              <Button type="submit" disabled={!online || invalidGuests}>
                Start preview visit
                <ArrowRight aria-hidden="true" />
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          {locked && (
            <Notice
              tone="info"
              icon={<LockKeyhole className="size-4" />}
              title="Bill with cashier · ordering locked"
            >
              Cashier will settle payment and close this visit. Guest service requests can still be
              completed.
            </Notice>
          )}
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0 space-y-6">
              <Card className="gap-0 rounded-card ring-border">
                <CardHeader className="pb-5">
                  <CardTitle>
                    <h3 className="text-heading font-bold">This visit</h3>
                  </CardTitle>
                  <CardDescription>
                    Everything ordered and requested at Table {table.number}.
                  </CardDescription>
                </CardHeader>
                <Tabs value={tab} onValueChange={setTab} className="gap-0">
                  <div className="px-5 sm:px-6">
                    <TabsList variant="line" aria-label="Visit details" className="max-w-full">
                      <TabsTrigger value="orders" className="gap-2">
                        Orders
                        <FloorCount value={tableOrders.length} />
                      </TabsTrigger>
                      <TabsTrigger value="requests" className="gap-2">
                        Guest requests
                        <FloorCount value={openRequests.length} />
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  <TabsContent value="orders" className="border-t border-border">
                    {tableOrders.length ? (
                      <div className="divide-y divide-border">
                        {tableOrders.map((order) => (
                          <FloorOrderRecord key={order.id} order={order} />
                        ))}
                      </div>
                    ) : (
                      <FloorEmpty title="No orders in this visit">
                        Orders will appear here when guests place them. This table is ready for
                        guest ordering.
                      </FloorEmpty>
                    )}
                  </TabsContent>
                  <TabsContent value="requests" className="border-t border-border">
                    {tableRequests.length ? (
                      <ul className="divide-y divide-border">
                        {tableRequests.map((request) => (
                          <li key={request.id} className="space-y-3 p-5 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <h4 className="flex items-center gap-2 text-sm font-semibold">
                                <BellRing aria-hidden="true" className="size-4" />
                                {request.label}
                              </h4>
                              <Badge variant={request.completed ? "success" : "warning"}>
                                {request.completed ? "Completed" : "Open"}
                              </Badge>
                            </div>
                            <p className="text-sm/6 text-muted-foreground">{request.message}</p>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <span className="text-xs text-muted-foreground">
                                {request.id} · Requested {request.minutes} min ago
                              </span>
                              {!request.completed && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={!online}
                                  onClick={() => completeRequest(request.id)}
                                  aria-label={`Complete request: ${request.label}`}
                                >
                                  <Check aria-hidden="true" />
                                  Complete request
                                </Button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <FloorEmpty title="No guest requests">
                        Requests for help, cutlery, or table service will appear here separately
                        from food orders.
                      </FloorEmpty>
                    )}
                  </TabsContent>
                </Tabs>
              </Card>
              <Card className="rounded-card ring-border">
                <CardHeader>
                  <CardTitle>
                    <h3 className="flex items-center gap-2 text-heading font-bold">
                      <StickyNote aria-hidden="true" className="size-5 text-muted-foreground" />
                      Visit note
                    </h3>
                  </CardTitle>
                  <CardDescription>
                    Keep the next person looking after this table informed.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <label htmlFor="table-visit-note" className="sr-only">
                    Visit note for Table {table.number}
                  </label>
                  <Textarea
                    id="table-visit-note"
                    value={note}
                    onChange={(event) => setNoteDraft(table.number, event.target.value)}
                    maxLength={500}
                    className="min-h-28"
                    placeholder="Guest preferences, allergies, or a service handoff…"
                    aria-describedby="table-note-help"
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p id="table-note-help" className="text-xs/5 text-muted-foreground">
                      For the floor team · <FloorCount value={note.length} />
                      /500 characters
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!online || note.trim() === table.note}
                      onClick={() => saveNote(table.number, note.trim())}
                    >
                      Save note
                      <Check aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
            <aside aria-label="Visit bill summary" className="space-y-4 xl:sticky xl:top-32">
              <Card className="rounded-card ring-border">
                <CardHeader>
                  <CardTitle>
                    <h3 className="flex items-center gap-2 text-heading font-bold">
                      <ReceiptText aria-hidden="true" className="size-5 text-muted-foreground" />
                      Running bill
                    </h3>
                  </CardTitle>
                  <CardDescription>All accepted orders in this visit.</CardDescription>
                </CardHeader>
                <CardContent>
                  <dl className="space-y-4 text-sm">
                    {tableOrders.map((order) => (
                      <div key={order.id} className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">#{order.id}</dt>
                        <dd className="font-semibold tabular-nums">
                          {formatFloorMoney(order.total)}
                        </dd>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
                      <dt className="font-semibold">Visit total</dt>
                      <dd className="text-2xl font-bold tabular-nums">{formatFloorMoney(total)}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs/5 text-muted-foreground">
                    Sample bill totals for this design preview.
                  </p>
                  <div className="mt-6 border-t border-border pt-5">
                    {locked ? (
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <LockKeyhole aria-hidden="true" className="size-4" />
                        Handed to cashier
                      </p>
                    ) : (
                      <>
                        <Button
                          className="w-full"
                          disabled={!online || unserved > 0 || tableOrders.length === 0}
                          aria-describedby="bill-handoff-help"
                          onClick={() => {
                            setHandoffError("");
                            setConfirmBill(true);
                          }}
                        >
                          Hand bill to cashier
                          <ArrowRight aria-hidden="true" />
                        </Button>
                        <p id="bill-handoff-help" className="mt-3 text-sm/6 text-muted-foreground">
                          {unserved > 0
                            ? "Serve all outstanding orders before handing off the bill."
                            : !tableOrders.length
                              ? "A bill can be handed off after this visit has orders."
                              : "Confirm with the guest before handing off. New ordering will be locked."}
                        </p>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
              <p className="flex gap-2 px-1 text-xs/5 text-muted-foreground">
                <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Cashier owns payment and visit closure. Floor staff handle the handoff.
              </p>
            </aside>
          </div>
        </>
      )}
      <Dialog open={confirmBill} onOpenChange={setConfirmBill}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hand off Table {table.number} bill?</DialogTitle>
            <DialogDescription>
              Confirm the guest is ready to settle. Cashier will handle payment and close the visit.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-inset bg-muted p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">Visit total</span>
              <span className="text-title font-bold tabular-nums">{formatFloorMoney(total)}</span>
            </div>
            <p className="mt-4 flex gap-2 text-sm/6 text-muted-foreground">
              <LockKeyhole aria-hidden="true" className="mt-1 size-4 shrink-0" />
              New food ordering will be locked. Guest service can continue.
            </p>
          </div>
          {!online && <Notice tone="warning">Reconnect before handing off the bill.</Notice>}
          {handoffError && (
            <Notice tone="error" role="alert">
              {handoffError}
            </Notice>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmBill(false)}>
              Keep visit open
            </Button>
            <Button
              disabled={!online || unserved > 0 || locked}
              onClick={() => {
                if (handoffBill(table.number)) setConfirmBill(false);
                else
                  setHandoffError(
                    "The bill could not be handed off. Check the connection and outstanding orders, then try again.",
                  );
              }}
            >
              Confirm handoff
              <ArrowRight aria-hidden="true" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
