"use client";

import { useId, useRef, useState } from "react";

import {
  IconAlertCircle,
  IconArrowRight,
  IconCheck,
  IconChefHat,
  IconClipboardList,
  IconClockHour3,
  IconInfoCircle,
  IconRefresh,
} from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";

import { kitchenLane, kitchenNeedsAttention, visibleKitchenTickets } from "@/lib/kitchen-queue";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { type KitchenStatus, type KitchenTicket } from "@/data/static/kitchen-queue";
import { kitchenSortOptions } from "@/data/static/kitchen-settings";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";
import styles from "./kitchen-queue.module.css";
import { KitchenRejectDialog } from "./kitchen-reject-dialog";
import { KitchenOrderActions, TicketItems, TicketStatus } from "./kitchen-ticket";

const lanes = [
  {
    id: "new",
    label: "New orders",
    short: "New",
    hint: "waiting",
    icon: IconClipboardList,
    tone: "bg-restaurant-info-soft text-foreground",
  },
  {
    id: "preparing",
    label: "Preparing",
    short: "Preparing",
    hint: "in the kitchen",
    icon: IconChefHat,
    tone: "bg-restaurant-warning-soft text-restaurant-warning-ink",
  },
  {
    id: "ready",
    label: "Ready",
    short: "Ready",
    hint: "for floor pickup",
    icon: IconCheck,
    tone: "bg-restaurant-success-soft text-restaurant-success-ink",
  },
] as const;

const sortOptions = kitchenSortOptions;

function Count({ value, label }: { value: number; label: string }) {
  return (
    <>
      <span aria-hidden="true" className="inline-flex tabular-nums">
        <SlidingNumber value={value} />
      </span>
      <span className="sr-only">
        {value} {label}
      </span>
    </>
  );
}

function QueueSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className={styles.filter}>
      <label id={id}>{label}</label>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger aria-labelledby={id} className="w-full bg-card text-foreground">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function KitchenQueue() {
  const {
    tickets,
    updateTicket,
    resetQueue,
    preferences,
    workspaceActive,
    viewRevision,
    orderingRevision,
  } = useKitchenPreview();
  const { acknowledge } = useActivity();
  const [filter, setFilter] = useState("all");
  const [table, setTable] = useState("all");
  const [sort, setSort] = useState<string>(preferences.queueSort);
  const [opening, setOpening] = useState(0);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [showRejected, setShowRejected] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const formId = useId();
  const feedbackRef = useRef<HTMLDivElement>(null);
  const visible = visibleKitchenTickets(tickets, filter, table, sort, preferences.attentionMinutes);
  const needsAttention = (ticket: KitchenTicket) =>
    preferences.attentionWarning && kitchenNeedsAttention(ticket, preferences.attentionMinutes);
  const rejected = tickets.filter((ticket) => ticket.status === "rejected");
  const details = tickets.find((ticket) => ticket.id === detailsId);
  const rejectTicket = tickets.find((ticket) => ticket.id === rejectId);
  const tableOptions = [
    { value: "all", label: "All tables" },
    ...[...new Set(tickets.map((ticket) => ticket.table))]
      .sort((a, b) => a - b)
      .map((number) => ({
        value: String(number),
        label: `Table ${String(number).padStart(2, "0")}`,
      })),
  ];
  const openTickets = tickets.filter((ticket) => kitchenLane(ticket) !== null);
  const displayedLanes = lanes.filter(
    (lane) => filter === "all" || filter === "attention" || filter === lane.id,
  );

  useActivityOpened(
    workspaceActive
      ? [...visible, ...(showRejected ? rejected : [])]
          .map((ticket) => `kitchen:${ticket.id}`)
          .concat(orderingRevision ? ["station:ordering"] : [])
      : [],
    `queue:${opening}:${viewRevision}`,
  );

  function changeView(nextFilter: string, nextTable = table, nextSort = sort) {
    setFilter(nextFilter);
    setTable(nextTable);
    setSort(nextSort);
    setOpening((value) => value + 1);
  }

  function moveTicket(ticket: KitchenTicket, next: KitchenStatus, rejectionReason?: string) {
    acknowledge([`kitchen:${ticket.id}`]);
    if (updateTicket(ticket.id, next, rejectionReason)) return;
    const result =
      next === "accepted"
        ? "accepted. Start preparing when cooking begins."
        : next === "preparing"
          ? "is now preparing."
          : next === "ready"
            ? "is ready for floor pickup."
            : `rejected: ${rejectionReason}.`;
    setFeedback(`Preview: #${ticket.id} ${result}`);
    if (next !== "rejected")
      window.requestAnimationFrame(() => {
        (document.getElementById(`kitchen-ticket-${ticket.id}`) ?? feedbackRef.current)?.focus();
      });
  }

  function openRejection(ticket: KitchenTicket) {
    setRejectId(ticket.id);
  }

  return (
    <div className={styles.queue}>
      <section aria-label="Kitchen queue summary" className={styles.metrics}>
        {[
          ...lanes,
          {
            id: "attention",
            short: "Attention",
            hint: `over ${preferences.attentionMinutes} minutes`,
            icon: IconAlertCircle,
            tone: "bg-restaurant-error-soft text-restaurant-error-ink",
          },
        ].map((metric) => {
          const count = openTickets.filter((ticket) =>
            metric.id === "attention"
              ? kitchenNeedsAttention(ticket, preferences.attentionMinutes)
              : kitchenLane(ticket) === metric.id,
          ).length;
          const Icon = metric.icon;
          return (
            <button
              key={metric.id}
              type="button"
              className={styles.metric}
              aria-pressed={filter === metric.id}
              onClick={() => changeView(filter === metric.id ? "all" : metric.id, "all")}
            >
              <span>
                <span className={styles.metricLabel}>{metric.short}</span>
                <KitchenActivityBadge
                  group={metric.id === "attention" ? "attention" : `lane:${metric.id}`}
                />
                <span className={styles.metricValue}>
                  <Count value={count} label={`${metric.short.toLowerCase()} tickets`} />
                </span>
                <span className="mt-1 block text-caption text-muted-foreground">{metric.hint}</span>
              </span>
              <span aria-hidden="true" className={`${styles.metricIcon} ${metric.tone}`}>
                <Icon className="size-5" stroke={1.75} />
              </span>
            </button>
          );
        })}
      </section>

      {preferences.readyReminder && tickets.some((ticket) => ticket.status === "ready") && (
        <Notice tone="success" icon={<IconCheck className="size-4" />}>
          <div className="flex flex-wrap items-center gap-3">
            <p>Prepared food is waiting for floor pickup.</p>
            <Button
              variant="outline"
              size="sm"
              className="h-auto min-h-(--height-sm) max-w-full min-w-0 py-3 whitespace-normal"
              onClick={() => changeView("ready", "all")}
            >
              View ready tickets
              <KitchenActivityBadge group="lane:ready" />
            </Button>
          </div>
        </Notice>
      )}
      <Tabs value={filter} onValueChange={(value) => changeView(String(value))}>
        <div className={styles.toolbar}>
          <div className="grid min-w-0 gap-2">
            <p className="text-caption font-semibold text-muted-foreground">View orders</p>
            <TabsList
              variant="tonal"
              aria-label="Filter kitchen queue"
              className="max-w-full overflow-x-auto"
            >
              <TabsTrigger
                value="all"
                onClick={() => {
                  if (filter === "attention" || filter === "all") changeView("all");
                }}
              >
                All
              </TabsTrigger>
              {lanes.map((lane) => (
                <TabsTrigger
                  key={lane.id}
                  value={lane.id}
                  onClick={() => {
                    if (filter === lane.id) changeView(lane.id);
                  }}
                >
                  {lane.short}
                  <KitchenActivityBadge group={`lane:${lane.id}`} />
                </TabsTrigger>
              ))}
              {filter === "attention" && (
                <TabsTrigger value="attention" onClick={() => changeView("attention")}>
                  Attention
                </TabsTrigger>
              )}
            </TabsList>
          </div>
          <div className={styles.filters}>
            <QueueSelect
              label="Table"
              value={table}
              options={tableOptions}
              onChange={(value) => changeView(filter, value)}
            />
            <QueueSelect
              label="Sort tickets"
              value={sort}
              options={sortOptions}
              onChange={(value) => changeView(filter, table, value)}
            />
          </div>
        </div>

        <TabsContent value={filter}>
          {filter === "attention" && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-inset bg-restaurant-error-soft px-4 py-2 text-sm text-restaurant-error-ink">
              <span className="flex items-center gap-2">
                <IconAlertCircle aria-hidden="true" className="size-4" />
                Showing tickets over {preferences.attentionMinutes} minutes
              </span>
              <Button variant="ghost" size="sm" onClick={() => changeView("all")}>
                Show all
              </Button>
            </div>
          )}
          {visible.length ? (
            <div
              className={`${styles.board} ${displayedLanes.length === 1 ? styles.singleLane : ""}`}
            >
              {displayedLanes.map((lane) => {
                const laneTickets = visible.filter((ticket) => kitchenLane(ticket) === lane.id);
                const Icon = lane.icon;
                return (
                  <section key={lane.id} className={styles.lane} aria-label={lane.label}>
                    <div className={`${styles.laneHeader} ${lane.tone}`}>
                      <h2 className="flex items-center gap-2 text-sm font-semibold">
                        <Icon aria-hidden="true" className="size-4" />
                        {lane.label}
                      </h2>
                      <div className="flex items-center gap-2">
                        <KitchenActivityBadge
                          ids={laneTickets.map((ticket) => ticket.id)}
                          interactive
                        />
                        <span className="text-sm font-semibold">
                          <Count value={laneTickets.length} label="tickets shown" />
                        </span>
                      </div>
                    </div>
                    <div className={styles.laneList}>
                      {laneTickets.map((ticket) => (
                        <ActivityRecord key={ticket.id} ids={[`kitchen:${ticket.id}`]}>
                          <article
                            className={styles.ticket}
                            data-attention={needsAttention(ticket)}
                            aria-label={`Order ${ticket.id}, Table ${ticket.table}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <TicketStatus ticket={ticket} />
                              <span
                                className={`flex items-center gap-1 text-caption font-medium tabular-nums ${needsAttention(ticket) ? "text-restaurant-error-ink" : "text-muted-foreground"}`}
                              >
                                <IconClockHour3 aria-hidden="true" className="size-3.5" />
                                <span className="sr-only">Order age: </span>
                                {ticket.minutes} min
                              </span>
                            </div>
                            <Link
                              href={`/kitchen/orders/${ticket.id}`}
                              id={`kitchen-ticket-${ticket.id}`}
                              className={styles.ticketHeading}
                              aria-label={`View order ${ticket.id} for Table ${ticket.table}`}
                            >
                              <span className="text-xl font-bold">
                                Table {String(ticket.table).padStart(2, "0")}
                              </span>
                              <span className="flex items-center gap-1 text-caption font-medium text-muted-foreground">
                                #<PreviewReference id={ticket.id} />
                                <IconArrowRight aria-hidden="true" className="size-4" />
                              </span>
                            </Link>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-caption text-muted-foreground">
                                {ticket.source}
                              </span>
                              <KitchenActivityBadge id={ticket.id} interactive />
                            </div>
                            <TicketItems ticket={ticket} />
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Quick view order ${ticket.id}`}
                              onClick={() => setDetailsId(ticket.id)}
                            >
                              Quick view
                            </Button>
                            {needsAttention(ticket) && (
                              <p className="flex items-center gap-1.5 text-caption font-semibold text-restaurant-error-ink">
                                <IconAlertCircle aria-hidden="true" className="size-4 shrink-0" />
                                Needs attention · over {preferences.attentionMinutes} min
                              </p>
                            )}
                            <KitchenOrderActions
                              ticket={ticket}
                              onTransition={moveTicket}
                              onReject={openRejection}
                            />
                          </article>
                        </ActivityRecord>
                      ))}
                      {!laneTickets.length && (
                        <p className="rounded-inset border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                          No {lane.short.toLowerCase()} tickets in this view.
                        </p>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="grid justify-items-center gap-3 rounded-card border border-border bg-card px-5 py-14 text-center">
              <IconClipboardList
                aria-hidden="true"
                className="size-9 text-muted-foreground"
                stroke={1.5}
              />
              <h2 className="text-heading font-bold">
                {openTickets.length ? "No tickets match this view" : "Kitchen is all clear"}
              </h2>
              <p className="max-w-prose text-body text-muted-foreground">
                {openTickets.length
                  ? "Try another table or queue stage to find the ticket you need."
                  : "There are no open tickets in this sample queue."}
              </p>
              <Button
                variant="outline"
                onClick={() => (openTickets.length ? changeView("all", "all") : setResetOpen(true))}
              >
                {openTickets.length ? "Clear filters" : "Restore shared demo"}
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div
        ref={feedbackRef}
        tabIndex={-1}
        role="status"
        aria-atomic="true"
        className={feedback ? "outline-none" : "sr-only"}
      >
        {feedback && (
          <Notice tone="success" icon={<IconCheck className="size-4" />}>
            {feedback}
          </Notice>
        )}
      </div>

      {rejected.length > 0 && (
        <section className="rounded-card border border-border bg-card p-4">
          <Button
            variant="ghost"
            aria-expanded={showRejected}
            aria-controls={`${formId}-rejected`}
            onClick={() => {
              setShowRejected((shown) => !shown);
              setOpening((value) => value + 1);
            }}
          >
            Rejected in this preview <Count value={rejected.length} label="rejected tickets" />
            <KitchenActivityBadge group="lane:rejected" />
          </Button>
          {showRejected && (
            <ul id={`${formId}-rejected`} className="mt-3 divide-y divide-border">
              {rejected.map((ticket) => (
                <li key={ticket.id} className="py-3">
                  <ActivityRecord ids={[`kitchen:${ticket.id}`]}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold">
                        #<PreviewReference id={ticket.id} /> · Table{" "}
                        {String(ticket.table).padStart(2, "0")}
                      </p>
                      <KitchenActivityBadge id={ticket.id} interactive />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{ticket.rejectionReason}</p>
                  </ActivityRecord>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className={styles.queueFoot}>
        <p className="flex items-center gap-2">
          <IconInfoCircle aria-hidden="true" className="size-4 shrink-0" />
          {preferences.attentionWarning
            ? `Tickets over ${preferences.attentionMinutes} minutes are highlighted.`
            : "Attention styling is off."}{" "}
          Floor staff handle pickup and serving.
        </p>
        <Button variant="ghost" size="sm" onClick={() => setResetOpen(true)}>
          <IconRefresh aria-hidden="true" className="size-4" />
          Restore shared demo
        </Button>
      </div>

      <Dialog open={resetOpen && workspaceActive} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restore the shared restaurant demo?</DialogTitle>
            <DialogDescription>
              This restores sample orders, visits, menu availability, requests, and payments across
              customer, floor staff, kitchen, and cashier previews.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep current work</DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                if (resetQueue()) return;
                changeView("all", "all", preferences.queueSort);
                setFeedback("Shared restaurant demo restored.");
                setShowRejected(false);
                setResetOpen(false);
              }}
            >
              Restore shared demo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(details) && workspaceActive}
        onOpenChange={(open) => {
          if (!open) setDetailsId(null);
        }}
      >
        {details && (
          <DialogContent
            finalFocus={() =>
              document.getElementById("kitchen-connection-title") ??
              document.getElementById("kitchen-session-title") ??
              true
            }
          >
            <DialogHeader>
              <DialogTitle>
                Table {String(details.table).padStart(2, "0")} · #{details.id}
              </DialogTitle>
              <DialogDescription>
                {details.source} · Sample order · {details.minutes} min since placed
              </DialogDescription>
            </DialogHeader>
            <TicketStatus ticket={details} />
            <TicketItems ticket={details} detailed />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Back to queue</DialogClose>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <KitchenRejectDialog
        key={rejectId ?? "closed"}
        ticket={workspaceActive ? rejectTicket : undefined}
        onClose={() => setRejectId(null)}
        onConfirm={(ticket, reason) => {
          moveTicket(ticket, "rejected", reason);
          setRejectId(null);
        }}
        returnFocus={feedbackRef}
      />
    </div>
  );
}
