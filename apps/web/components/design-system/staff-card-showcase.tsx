"use client";

import { useRef, useState } from "react";

import { ActivityBadge, ActivityProvider, useActivity } from "@workspace/ui/behavior/activity";
import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardFooter, CardHeader } from "@workspace/ui/components/m3e/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { ConfirmRecordAction } from "@workspace/ui/components/m3e/confirm-record-action";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Separator } from "@workspace/ui/components/m3e/separator";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import {
  staffCardBill,
  staffCardHandoff,
  staffCardPreviousReceipt,
  staffCardRequest,
  staffCardRequestEvents,
  staffCardTables,
  staffCardTicket,
  staffCardToken,
} from "@/data/static/staff-card-showcase";

type Status = {
  label: string;
  icon: string;
  tone: "outline" | "secondary" | "tertiary";
};

const tableStatuses = {
  free: { label: "Free", icon: "event_seat", tone: "outline" },
  occupied: { label: "Occupied", icon: "groups", tone: "secondary" },
  settling: { label: "Settling", icon: "lock", tone: "tertiary" },
  resetting: { label: "Resetting", icon: "cleaning_services", tone: "outline" },
} satisfies Record<(typeof staffCardTables)[number]["status"], Status>;

function WorkStatus({ label, icon, tone }: Status) {
  return (
    <Badge variant={tone}>
      <Icon name={icon} fill={false} data-icon="inline-start" />
      {label}
    </Badge>
  );
}

function StaffCardAmount({ value }: { value: number }) {
  return (
    <>
      <span aria-hidden="true">
        ₹<SlidingNumber value={value} locale="en-IN" useGrouping decimalPlaces={2} />
      </span>
      <span className="sr-only">{formatMoney(value)}</span>
    </>
  );
}

function TableVisitCard({
  table,
  paymentRecorded,
}: {
  table: (typeof staffCardTables)[number];
  paymentRecorded: boolean;
}) {
  const [seated, setSeated] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const status = seated ? "occupied" : table.status;
  const guests = seated ? 2 : table.guests;
  const detail =
    status === "settling"
      ? paymentRecorded
        ? "Payment recorded. Cashier will close the visit."
        : "Cashier is settling the bill. Ordering is paused."
      : status === "resetting"
        ? "Cleaning is in progress. Seat guests once the reset is complete."
        : seated
          ? "Guests seated. This visit is ready for orders."
          : "Visit V-007 is open for orders.";
  const detailLabel =
    status === "settling"
      ? "Bill status"
      : status === "resetting"
        ? "Reset details"
        : "Visit details";

  return (
    <Collapsible
      open={detailsOpen}
      onOpenChange={(open) => {
        hapticFeedback("selection");
        if (open && status === "free") setSeated(true);
        setDetailsOpen(open);
      }}
    >
      <Card variant={status === "occupied" ? "filled" : "outlined"} className="h-full">
        <CardHeader>
          <div role="status" className="mb-2">
            <WorkStatus {...tableStatuses[status]} />
          </div>
          <Typography as="h4" variant="H2">
            Table {table.number}
          </Typography>
          <Typography variant="B2" tone="muted">
            {table.zone}
          </Typography>
        </CardHeader>
        <CardContent>
          <Typography variant="S2">
            <span aria-hidden="true">
              <SlidingNumber value={guests} /> guests
            </span>
            <span className="sr-only">{guests} guests</span>
          </Typography>
          <Typography variant="Caption" tone="muted">
            {table.capacity} seats
          </Typography>
        </CardContent>
        <CollapsibleContent>
          <CardContent>
            <Typography variant="B2" tone="muted">
              {detail}
            </Typography>
          </CardContent>
        </CollapsibleContent>
        <CardFooter className="mt-auto">
          <CollapsibleTrigger render={<Button variant={status === "free" ? "tonal" : "text"} />}>
            {status === "free" ? (
              <>
                <Icon name="person_add" />
                Seat 2 guests
              </>
            ) : (
              <>
                {detailLabel}
                <Icon name={detailsOpen ? "expand_less" : "expand_more"} />
              </>
            )}
          </CollapsibleTrigger>
        </CardFooter>
      </Card>
    </Collapsible>
  );
}

function TicketLines({
  items,
}: {
  items: readonly { readonly name: string; readonly quantity: number; readonly options?: string }[];
}) {
  return (
    <ul className="grid gap-3">
      {items.map(({ name, quantity, options }) => (
        <li key={name} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
          <Typography as="span" variant="S2">
            {quantity} ×
          </Typography>
          <div className="grid gap-1">
            <Typography as="span" variant="S2">
              {name}
            </Typography>
            {options && (
              <Typography variant="B2" tone="muted">
                {options}
              </Typography>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

const kitchenSteps = [
  { label: "Accepted", icon: "check", tone: "outline", action: "Start preparing" },
  { label: "Preparing", icon: "skillet", tone: "secondary", action: "Mark ready" },
  { label: "Ready", icon: "check_circle", tone: "tertiary", action: "Mark ready" },
] as const;

function KitchenTicketCard() {
  const [stage, setStage] = useState(0);
  const status = kitchenSteps[stage]!;
  const ticket = staffCardTicket;

  return (
    <Card size="lg" variant="outlined" className="h-full">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Kitchen ticket
        </Typography>
        <Typography variant="B2" tone="muted">
          #{ticket.reference} · Table {ticket.table}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div role="status">
            <WorkStatus {...status} />
          </div>
          <Typography
            as="span"
            variant="B2"
            tone="muted"
            className="inline-flex items-center gap-1"
          >
            <Icon name="schedule" size={18} />
            {ticket.age}
          </Typography>
        </div>
        <Separator />
        <TicketLines items={ticket.items} />
        <div className="grid gap-1 rounded-md bg-surface-container p-3">
          <Typography as="span" variant="S3">
            Preparation note
          </Typography>
          <Typography variant="B2">{ticket.note}</Typography>
        </div>
      </CardContent>
      <CardFooter className="mt-auto">
        <Button
          disabled={stage === kitchenSteps.length - 1}
          onClick={() => {
            hapticFeedback("selection");
            setStage((current) => Math.min(current + 1, kitchenSteps.length - 1));
          }}
        >
          <Icon name={stage === 0 ? "skillet" : "check"} />
          {status.action}
        </Button>
      </CardFooter>
    </Card>
  );
}

const deliverySteps = [
  { label: "Ready", icon: "room_service", tone: "tertiary", action: "Pick up order" },
  { label: "Picked up", icon: "schedule", tone: "secondary", action: "Mark served" },
  { label: "Served", icon: "check_circle", tone: "secondary", action: "Mark served" },
] as const;

function ReadyHandoffCard() {
  const [stage, setStage] = useState(0);
  const status = deliverySteps[stage]!;
  const handoff = staffCardHandoff;

  return (
    <Card size="lg" variant="filled" className="h-full">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Ready to serve
        </Typography>
        <Typography variant="B2" tone="muted">
          #{handoff.reference}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div role="status">
          <WorkStatus {...status} />
        </div>
        <dl className="grid gap-2 rounded-md bg-surface-container-low p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-outline-variant pb-2">
            <Typography as="dt" variant="B2" tone="muted">
              Pickup
            </Typography>
            <Typography as="dd" variant="S2">
              {handoff.pickup}
            </Typography>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Typography as="dt" variant="B2" tone="muted">
              Destination
            </Typography>
            <Typography as="dd" variant="S2">
              {handoff.destination}
            </Typography>
          </div>
        </dl>
        <TicketLines items={handoff.items} />
      </CardContent>
      <CardFooter className="mt-auto">
        <Button
          disabled={stage === deliverySteps.length - 1}
          onClick={() => {
            hapticFeedback("selection");
            setStage((current) => Math.min(current + 1, deliverySteps.length - 1));
          }}
        >
          <Icon name={stage === 0 ? "room_service" : "check"} />
          {status.action}
        </Button>
      </CardFooter>
    </Card>
  );
}

function RequestCard({ completed, onComplete }: { completed: boolean; onComplete: () => void }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const { acknowledge, isUnseen } = useActivity();
  const request = staffCardRequest;
  const status = completed
    ? ({ label: "Completed", icon: "check_circle", tone: "secondary" } as const)
    : ({ label: "Open", icon: "schedule", tone: "outline" } as const);

  return (
    <Collapsible
      className="h-full"
      open={detailsOpen}
      onOpenChange={(open) => {
        hapticFeedback("selection");
        if (open) acknowledge([request.id]);
        setDetailsOpen(open);
      }}
    >
      <Card size="lg" variant="outlined" className="h-full">
        <CardHeader>
          <Typography as="h4" variant="S1">
            Service request
          </Typography>
          <Typography variant="B2" tone="muted">
            Table {request.table} · {request.age}
          </Typography>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div role="status">
              <WorkStatus {...status} />
            </div>
            {isUnseen(request.id) && <ActivityBadge label="New service request activity" />}
          </div>
          <Typography variant="S2">{request.name}</Typography>
        </CardContent>
        <CollapsibleContent>
          <CardContent>
            <Typography variant="B2" tone="muted">
              {request.note}
            </Typography>
          </CardContent>
        </CollapsibleContent>
        <CardFooter className="mt-auto flex-wrap">
          <Button
            disabled={completed}
            onClick={() => {
              hapticFeedback("selection");
              acknowledge([request.id]);
              setDetailsOpen(false);
              onComplete();
            }}
          >
            <Icon name="check" />
            Complete request
          </Button>
          <CollapsibleTrigger render={<Button variant="text" />}>
            {detailsOpen ? "Hide details" : "View details"}
          </CollapsibleTrigger>
        </CardFooter>
      </Card>
    </Collapsible>
  );
}

function CounterTokenCard() {
  const token = staffCardToken;
  return (
    <Card size="lg" variant="filled" className="h-full">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Counter token
        </Typography>
        <Typography variant="B2" tone="muted">
          {token.counter}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-tertiary-container p-4 text-on-tertiary-container">
          <Typography variant="Display" as="span">
            {token.prefix}-{token.number}
          </Typography>
          <Icon name="point_of_sale" size={32} />
        </div>
        <div className="flex flex-wrap gap-2">
          <WorkStatus label="Paid" icon="payments" tone="secondary" />
          <WorkStatus label="Awaiting collection" icon="takeout_dining" tone="outline" />
        </div>
        <TicketLines items={token.items} />
      </CardContent>
      <CardFooter className="mt-auto justify-between">
        <Typography as="span" variant="B2" tone="muted">
          Amount paid
        </Typography>
        <Typography as="span" variant="S2">
          {formatMoney(token.amount)}
        </Typography>
      </CardFooter>
    </Card>
  );
}

function BillSettlementCard({ paid, onPayment }: { paid: boolean; onPayment: () => void }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmTrigger = useRef<HTMLButtonElement>(null);
  const billStatus = useRef<HTMLDivElement>(null);
  const bill = staffCardBill;
  const balance = paid ? 0 : bill.due;

  return (
    <Card size="lg" variant="outlined" className="h-full">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Bill settlement
        </Typography>
        <Typography variant="B2" tone="muted">
          Table {bill.table} · {bill.visit}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div ref={billStatus} tabIndex={-1} role="status" className="w-fit">
          <WorkStatus
            label={paid ? "Paid" : "Awaiting payment"}
            icon={paid ? "check_circle" : "schedule"}
            tone={paid ? "secondary" : "tertiary"}
          />
        </div>
        <dl className="grid gap-1">
          <Typography as="dt" variant="B2" tone="muted">
            Amount due
          </Typography>
          <Typography as="dd" variant="Display">
            <StaffCardAmount value={balance} />
          </Typography>
        </dl>
        <Separator />
        <div className="flex items-center gap-2">
          <Icon name="payments" />
          <Typography as="span" variant="B2">
            {bill.method}
          </Typography>
        </div>
      </CardContent>
      <CardFooter className="mt-auto">
        <Button
          ref={confirmTrigger}
          disabled={paid}
          onClick={() => {
            hapticFeedback("selection");
            setConfirmOpen(true);
          }}
        >
          <Icon name="check" />
          Record payment
        </Button>
      </CardFooter>
      <ConfirmRecordAction
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Record sample cash payment?"
        description={`Confirm that you counted ${formatMoney(bill.due)} in cash for Table ${bill.table}. The sample receipt will update after confirmation.`}
        confirmLabel="Confirm cash payment"
        finalFocus={paid ? billStatus : confirmTrigger}
        onConfirm={() => {
          onPayment();
          setConfirmOpen(false);
        }}
      />
    </Card>
  );
}

function ReceiptCard({ paymentRecorded }: { paymentRecorded: boolean }) {
  const bill = staffCardBill;
  const receipt = paymentRecorded
    ? { ...bill.receipt, table: bill.table, amount: bill.due, method: bill.method }
    : staffCardPreviousReceipt;

  return (
    <Card size="lg" variant="elevated" className="h-full">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Receipt
        </Typography>
        <Typography variant="B2" tone="muted">
          Table {receipt.table}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
            <Icon name="receipt_long" />
          </div>
          <div>
            <Typography variant="S3">Payment recorded</Typography>
            <Typography variant="B2" tone="muted">
              {receipt.time}
            </Typography>
          </div>
        </div>
        <Separator />
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2">
          <Typography as="dt" variant="B2" tone="muted">
            Reference
          </Typography>
          <Typography as="dd" variant="Code" className="text-right">
            {receipt.reference}
          </Typography>
          <Typography as="dt" variant="B2" tone="muted">
            Payment method
          </Typography>
          <Typography as="dd" variant="B2" className="text-right">
            {receipt.method}
          </Typography>
        </dl>
      </CardContent>
      <CardFooter className="mt-auto flex-wrap justify-between">
        <Typography as="span" variant="S3">
          Amount paid
        </Typography>
        <Typography as="span" variant="Total">
          <StaffCardAmount value={receipt.amount} />
        </Typography>
      </CardFooter>
    </Card>
  );
}

export function StaffCardShowcase() {
  const [requestComplete, setRequestComplete] = useState(false);
  const [paymentRecorded, setPaymentRecorded] = useState(false);

  return (
    <section
      aria-labelledby="staff-card-heading"
      className="grid min-w-0 gap-8 pt-6 sm:gap-10 sm:pt-8"
    >
      <header className="grid gap-1">
        <Typography as="h2" id="staff-card-heading" variant="H1">
          Staff operations
        </Typography>
        <Typography variant="B2" tone="muted">
          Sample records for kitchen, floor, and cashier.
        </Typography>
      </header>
      <section aria-labelledby="staff-card-tables" className="grid gap-3">
        <Typography as="h3" id="staff-card-tables" variant="H2">
          Table visits
        </Typography>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {staffCardTables.map((table) => (
            <TableVisitCard key={table.number} table={table} paymentRecorded={paymentRecorded} />
          ))}
        </div>
      </section>
      <section aria-labelledby="staff-card-service" className="grid gap-3">
        <Typography as="h3" id="staff-card-service" variant="H2">
          Kitchen and floor
        </Typography>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <KitchenTicketCard />
          <ReadyHandoffCard />
          <ActivityProvider
            scope="preview:spice-garden:card-gallery-viewer:floor:main-floor"
            events={staffCardRequestEvents[requestComplete ? "completed" : "open"]}
          >
            <RequestCard completed={requestComplete} onComplete={() => setRequestComplete(true)} />
          </ActivityProvider>
        </div>
      </section>
      <section aria-labelledby="staff-card-cashier" className="grid gap-3">
        <Typography as="h3" id="staff-card-cashier" variant="H2">
          Cashier
        </Typography>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <CounterTokenCard />
          <BillSettlementCard paid={paymentRecorded} onPayment={() => setPaymentRecorded(true)} />
          <ReceiptCard paymentRecorded={paymentRecorded} />
        </div>
      </section>
    </section>
  );
}
