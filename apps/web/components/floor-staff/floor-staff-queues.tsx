"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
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
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCheck,
  Clock3,
  LockKeyhole,
  ReceiptText,
  Search,
  X,
} from "lucide-react";

import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import {
  FloorCount,
  FloorEmpty,
  FloorPreviewNotice,
  formatFloorMoney,
} from "./floor-staff-service-shared";

function QueueIntro({
  title,
  description,
  icon,
  badge,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  badge: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-inset bg-muted text-foreground">
          {icon}
        </span>
        <div>
          <h2 className="text-title font-bold">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm/6 text-muted-foreground">{description}</p>
        </div>
      </div>
      {badge}
    </div>
  );
}

function QueueSearch({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative w-full lg:max-w-sm">
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="pr-12 pl-11"
      />
      {value ? (
        <Button
          size="icon-sm"
          variant="ghost"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          aria-label="Clear search"
          onClick={() => onChange("")}
        >
          <X aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}

export function FloorStaffRequestsQueue() {
  const { requests, requestCount, online, completeRequest } = useFloorStaffPreview();
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^table\s*/, "");
  const visible = requests
    .filter(
      (request) =>
        (status === "completed" ? request.completed : !request.completed) &&
        (!query ||
          String(request.table) === query ||
          request.label.toLowerCase().includes(query) ||
          request.message.toLowerCase().includes(query)),
    )
    .sort((a, b) => b.minutes - a.minutes);

  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8">
      <FloorPreviewNotice />
      <QueueIntro
        title="Service requests"
        description="Guest requests stay separate from food orders. Complete each request once the guest has what they need."
        icon={<BellRing aria-hidden="true" className="size-5" />}
        badge={
          <Badge variant="warning" size="lg">
            <FloorCount value={requestCount} /> open
          </Badge>
        }
      />
      <Card className="rounded-card ring-border">
        <CardContent>
          <Tabs value={status} onValueChange={setStatus} className="gap-5">
            <div className="flex min-w-0 flex-col justify-between gap-4 lg:flex-row">
              <TabsList aria-label="Service request status" className="max-w-full self-start">
                <TabsTrigger value="open" className="gap-2">
                  Open <FloorCount value={requestCount} />
                </TabsTrigger>
                <TabsTrigger value="completed" className="gap-2">
                  Completed{" "}
                  <FloorCount value={requests.filter((request) => request.completed).length} />
                </TabsTrigger>
              </TabsList>
              <QueueSearch
                id="request-queue-search"
                value={search}
                onChange={setSearch}
                placeholder="Search table or request"
              />
            </div>
            {(["open", "completed"] as const).map((tab) => (
              <TabsContent key={tab} value={tab}>
                <p role="status" className="mb-4 text-sm text-muted-foreground">
                  <FloorCount value={visible.length} />{" "}
                  {visible.length === 1 ? "request" : "requests"}
                  {search ? " found" : ` ${tab}`}
                </p>
                {visible.length ? (
                  <div className="divide-y divide-border rounded-inset border border-border">
                    {visible.map((request) => (
                      <article key={request.id} className="p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <Button
                              render={<Link href={`/floor-staff/tables/${request.table}`} />}
                              nativeButton={false}
                              role="link"
                              variant="link"
                              className="h-auto p-0 text-lg text-foreground"
                            >
                              Table {request.table} <ArrowRight aria-hidden="true" />
                            </Button>
                            <h3 className="mt-2 font-semibold">{request.label}</h3>
                          </div>
                          <Badge variant={request.completed ? "success" : "warning"} size="lg">
                            {request.completed ? (
                              <CheckCheck aria-hidden="true" />
                            ) : (
                              <Clock3 aria-hidden="true" />
                            )}
                            {request.completed ? "Completed" : `${request.minutes} min`}
                          </Badge>
                        </div>
                        <p className="mt-2 text-sm/6 text-muted-foreground">{request.message}</p>
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {request.id}
                          </span>
                          {!request.completed ? (
                            <Button
                              disabled={!online}
                              onClick={() => completeRequest(request.id)}
                              aria-label={`Complete ${request.label} for Table ${request.table}`}
                            >
                              <Check aria-hidden="true" /> Complete request
                            </Button>
                          ) : (
                            <span className="flex items-center gap-2 text-sm text-restaurant-success-ink">
                              <CheckCheck aria-hidden="true" className="size-4" /> Guest helped
                            </span>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <FloorEmpty title={search ? "No matching requests" : `No ${tab} requests`}>
                    {search
                      ? "Try a table number or request description."
                      : tab === "open"
                        ? "New guest requests will appear here automatically."
                        : "Completed requests will remain available for service handoff context."}
                  </FloorEmpty>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

export function FloorStaffBillQueue() {
  const { tables, orders, billCount, online, handoffBill } = useFloorStaffPreview();
  const [status, setStatus] = useState("requested");
  const [search, setSearch] = useState("");
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [handoffError, setHandoffError] = useState("");
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^table\s*/, "");
  const selected = tables.find((table) => table.number === selectedTable);
  const visible = tables
    .filter(
      (table) =>
        table.bill === status &&
        (!query ||
          String(table.number).includes(query) ||
          table.visitId?.toLowerCase().includes(query)),
    )
    .sort((a, b) => (b.billRequestedMinutes ?? 0) - (a.billRequestedMinutes ?? 0));

  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8">
      <FloorPreviewNotice />
      <QueueIntro
        title="Bill handoff"
        description="Review the visit, confirm the guest is ready, then hand the bill to cashier. Cashier owns payment and visit closure."
        icon={<ReceiptText aria-hidden="true" className="size-5" />}
        badge={
          <Badge variant="info" size="lg">
            <FloorCount value={billCount} /> waiting
          </Badge>
        }
      />
      <Notice tone="info" icon={<LockKeyhole className="size-4" />} title="Handoff locks ordering">
        New food orders are blocked after handoff. Floor staff never record payment or mark a visit
        paid.
      </Notice>
      <Card className="rounded-card ring-border">
        <CardContent>
          <Tabs value={status} onValueChange={setStatus} className="gap-5">
            <div className="flex min-w-0 flex-col justify-between gap-4 lg:flex-row">
              <TabsList aria-label="Bill handoff status" className="max-w-full self-start">
                <TabsTrigger value="requested" className="gap-2">
                  Waiting <FloorCount value={billCount} />
                </TabsTrigger>
                <TabsTrigger value="settling" className="gap-2">
                  With cashier{" "}
                  <FloorCount value={tables.filter((table) => table.bill === "settling").length} />
                </TabsTrigger>
              </TabsList>
              <QueueSearch
                id="bill-queue-search"
                value={search}
                onChange={setSearch}
                placeholder="Search table or visit"
              />
            </div>
            {(["requested", "settling"] as const).map((tab) => (
              <TabsContent key={tab} value={tab}>
                <p role="status" className="mb-4 text-sm text-muted-foreground">
                  <FloorCount value={visible.length} /> {visible.length === 1 ? "bill" : "bills"}
                  {search ? " found" : tab === "requested" ? " waiting" : " with cashier"}
                </p>
                {visible.length ? (
                  <div className="grid items-start gap-4 xl:grid-cols-2">
                    {visible.map((table) => {
                      const tableOrders = orders.filter((order) => order.table === table.number);
                      const total = tableOrders.reduce((sum, order) => sum + order.total, 0);
                      const unserved = tableOrders.filter(
                        (order) => order.status !== "Served",
                      ).length;
                      return (
                        <article
                          key={table.number}
                          className="rounded-inset border border-border p-5 sm:p-6"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <Button
                                render={<Link href={`/floor-staff/tables/${table.number}`} />}
                                nativeButton={false}
                                role="link"
                                variant="link"
                                className="h-auto p-0 text-lg text-foreground"
                              >
                                Table {table.number} <ArrowRight aria-hidden="true" />
                              </Button>
                              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                {table.visitId}
                              </p>
                            </div>
                            <Badge
                              variant={table.bill === "requested" ? "warning" : "info"}
                              size="lg"
                            >
                              {table.bill === "requested" ? "Bill requested" : "With cashier"}
                            </Badge>
                          </div>
                          {table.bill === "requested" &&
                          table.billRequestedMinutes !== undefined ? (
                            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Clock3 aria-hidden="true" className="size-4" />
                              Requested {table.billRequestedMinutes} min ago
                            </p>
                          ) : null}
                          <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-border py-4 text-sm">
                            <div>
                              <dt className="text-xs text-muted-foreground">Guests</dt>
                              <dd className="mt-1 font-semibold tabular-nums">{table.guests}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted-foreground">Orders</dt>
                              <dd className="mt-1 font-semibold tabular-nums">
                                {tableOrders.length}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted-foreground">Total</dt>
                              <dd className="mt-1 font-semibold tabular-nums">
                                {formatFloorMoney(total)}
                              </dd>
                            </div>
                          </dl>
                          {table.bill === "requested" ? (
                            <div className="mt-5">
                              <Button
                                className="w-full"
                                disabled={!online || unserved > 0 || tableOrders.length === 0}
                                onClick={() => {
                                  setHandoffError("");
                                  setSelectedTable(table.number);
                                }}
                              >
                                Review and hand off <ArrowRight aria-hidden="true" />
                              </Button>
                              {unserved > 0 ? (
                                <p className="mt-2 text-sm text-muted-foreground">
                                  Serve {unserved} outstanding {unserved === 1 ? "order" : "orders"}{" "}
                                  first.
                                </p>
                              ) : null}
                            </div>
                          ) : (
                            <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-restaurant-info">
                              <LockKeyhole aria-hidden="true" className="size-4" /> Ordering locked
                              · cashier settling
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <FloorEmpty
                    title={
                      search
                        ? "No matching bills"
                        : tab === "requested"
                          ? "No bills waiting"
                          : "No bills with cashier"
                    }
                  >
                    {search
                      ? "Try a table number or visit ID."
                      : "Bill handoffs will appear here as visits move through settlement."}
                  </FloorEmpty>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
      <Dialog
        open={selectedTable !== null}
        onOpenChange={(open) => !open && setSelectedTable(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hand off Table {selected?.number} bill?</DialogTitle>
            <DialogDescription>
              Confirm the guest is ready to settle. Cashier will handle payment and close the visit.
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="rounded-inset bg-muted p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm">Visit total</span>
                <span className="text-title font-bold tabular-nums">
                  {formatFloorMoney(
                    orders
                      .filter((order) => order.table === selected.number)
                      .reduce((sum, order) => sum + order.total, 0),
                  )}
                </span>
              </div>
              <p className="mt-4 flex gap-2 text-sm/6 text-muted-foreground">
                <LockKeyhole aria-hidden="true" className="mt-1 size-4 shrink-0" /> New food
                ordering will be locked. Guest service can continue.
              </p>
            </div>
          ) : null}
          {handoffError ? (
            <Notice tone="error" role="alert">
              {handoffError}
            </Notice>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedTable(null)}>
              Keep visit open
            </Button>
            <Button
              disabled={!online || !selected}
              onClick={() => {
                if (selected && handoffBill(selected.number)) setSelectedTable(null);
                else
                  setHandoffError(
                    "The bill could not be handed off. Check outstanding orders and try again.",
                  );
              }}
            >
              Confirm handoff <ArrowRight aria-hidden="true" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
