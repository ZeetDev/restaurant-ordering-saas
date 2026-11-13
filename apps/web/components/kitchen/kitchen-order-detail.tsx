"use client";

import { useRef, useState } from "react";

import {
  IconAlertCircle,
  IconArrowLeft,
  IconCheck,
  IconClipboardList,
  IconInfoCircle,
} from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

import { kitchenNeedsAttention } from "@/lib/kitchen-queue";

import { PreviewReference } from "@/components/preview-reference";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { kitchenOrderContextPreview } from "@/data/static/kitchen-menu";
import type { KitchenStatus, KitchenTicket } from "@/data/static/kitchen-queue";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";
import { KitchenRejectDialog } from "./kitchen-reject-dialog";
import { KitchenOrderActions, TicketItems, TicketStatus } from "./kitchen-ticket";
import styles from "./kitchen-workspace.module.css";

const steps = ["Received", "Accepted", "Preparing", "Ready"];
const ranks = {
  new: 0,
  accepted: 1,
  preparing: 2,
  ready: 3,
  "picked-up": 4,
  served: 5,
  rejected: -1,
};

export function KitchenOrderDetail({ orderId }: { orderId: string }) {
  const { tickets, updateTicket, preferences, workspaceActive, viewRevision } = useKitchenPreview();
  const { acknowledge } = useActivity();
  const ticket = tickets.find((entry) => entry.id === orderId);
  const [rejecting, setRejecting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const feedbackRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLHeadingElement>(null);
  useActivityOpened(
    workspaceActive && ticket ? [`kitchen:${ticket.id}`] : [],
    `order-detail:${orderId}:${viewRevision}`,
  );

  function transition(current: KitchenTicket, next: KitchenStatus, reason?: string) {
    acknowledge([`kitchen:${current.id}`]);
    if (updateTicket(current.id, next, reason)) return;
    setFeedback(
      next === "rejected"
        ? `Preview: order rejected. ${reason}.`
        : next === "accepted"
          ? "Preview: order accepted. Start preparing when cooking begins."
          : next === "preparing"
            ? "Preview: preparation started."
            : "Preview: order ready for floor pickup.",
    );
    if (next !== "rejected") window.requestAnimationFrame(() => actionsRef.current?.focus());
  }

  if (!ticket)
    return (
      <div className={styles.workspace}>
        <div className={`${styles.panel} grid justify-items-center gap-4 py-14 text-center`}>
          <IconClipboardList
            aria-hidden="true"
            className="size-10 text-muted-foreground"
            stroke={1.5}
          />
          <h2 className="text-heading font-bold">Order not found</h2>
          <p className="max-w-prose text-body text-muted-foreground">
            This ticket is not part of the sample kitchen queue. Return to the queue to open an
            available order.
          </p>
          <Button render={<Link href="/kitchen" />} nativeButton={false} variant="outline">
            <IconArrowLeft aria-hidden="true" className="size-4" />
            Back to queue
          </Button>
        </div>
      </div>
    );

  const totalItems = ticket.items.reduce((sum, item) => sum + item.quantity, 0);
  const placed = kitchenOrderContextPreview.snapshotMinutes - ticket.minutes;
  const placedTime = `${Math.floor(placed / 60) % 12 || 12}:${String(placed % 60).padStart(2, "0")} ${placed >= 720 ? "PM" : "AM"}`;

  return (
    <div className={styles.workspace}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button render={<Link href="/kitchen" />} nativeButton={false} variant="ghost" size="sm">
          <IconArrowLeft aria-hidden="true" className="size-4" />
          Back to queue
        </Button>
        <p className="text-caption text-muted-foreground">
          Sample ticket · #<PreviewReference id={ticket.id} />
        </p>
      </div>

      <ActivityRecord ids={[`kitchen:${ticket.id}`]}>
        <section className={styles.panel} aria-label="Order summary">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-5">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <TicketStatus ticket={ticket} />
                <Badge variant="neutral">{ticket.source}</Badge>
                <KitchenActivityBadge id={ticket.id} interactive />
              </div>
              <h2 className="text-display font-bold">
                Table {String(ticket.table).padStart(2, "0")}
              </h2>
              <p className="mt-1 text-body text-muted-foreground">
                Order #<PreviewReference id={ticket.id} />
              </p>
            </div>
            <Badge
              variant={
                preferences.attentionWarning &&
                kitchenNeedsAttention(ticket, preferences.attentionMinutes)
                  ? "destructive"
                  : "neutral"
              }
              className="min-h-(--height-sm) px-4"
            >
              {ticket.minutes} min since placed
            </Badge>
          </div>
          <dl className={styles.facts}>
            <div>
              <dt>Placed in sample snapshot</dt>
              <dd>{placedTime}</dd>
            </div>
            <div>
              <dt>Payment awareness</dt>
              <dd>{ticket.payment ?? kitchenOrderContextPreview.payment}</dd>
            </div>
            <div>
              <dt>Order source</dt>
              <dd>{ticket.source}</dd>
            </div>
            <div>
              <dt>Table visit</dt>
              <dd>{ticket.visit ?? kitchenOrderContextPreview.visit}</dd>
            </div>
          </dl>
        </section>
      </ActivityRecord>

      {ticket.status !== "rejected" && (
        <section className={styles.panel} aria-label="Kitchen order progress">
          <ol className={styles.lifecycle}>
            {steps.map((step, index) => (
              <li
                key={step}
                className={styles.step}
                aria-current={ranks[ticket.status] === index ? "step" : undefined}
              >
                <span className={styles.stepNumber} data-complete={index <= ranks[ticket.status]}>
                  {index < ranks[ticket.status] ? (
                    <IconCheck aria-label="Completed" className="size-4" />
                  ) : (
                    <span aria-hidden="true">{index + 1}</span>
                  )}
                </span>
                <span>
                  {step}
                  {index < ranks[ticket.status] && <span className="sr-only"> completed</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className={styles.detailGrid}>
        <section className={styles.panel} aria-labelledby="kitchen-detail-items">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="kitchen-detail-items" className="text-heading font-bold">
              Items
            </h2>
            <Badge variant="neutral">
              {totalItems} items · {ticket.items.length} lines
            </Badge>
          </div>
          <p className="mb-5 text-body text-muted-foreground">
            Quantities, variants, and instructions for preparing this ticket.
          </p>
          <TicketItems ticket={ticket} detailed />
        </section>

        <section className={`${styles.panel} grid gap-5`} aria-labelledby="kitchen-detail-actions">
          <h2
            id="kitchen-detail-actions"
            ref={actionsRef}
            tabIndex={-1}
            className="text-heading font-bold outline-none"
          >
            Kitchen action
          </h2>
          <p className="text-body text-muted-foreground">
            {ticket.status === "new"
              ? "Review all items and preparation notes before accepting this ticket."
              : ticket.status === "accepted"
                ? "The order is accepted. Start preparation when the kitchen begins cooking."
                : ticket.status === "preparing"
                  ? "Mark the ticket ready when every item is prepared for service."
                  : ticket.status === "ready"
                    ? "Food is ready. Floor staff handle pickup and serving."
                    : ticket.status === "picked-up"
                      ? "Floor staff have picked up this order."
                      : ticket.status === "served"
                        ? "Floor staff have served this order."
                        : "This order has left the active kitchen queue."}
          </p>
          {ticket.status === "rejected" ? (
            <Notice
              tone="error"
              title="Order rejected"
              icon={<IconAlertCircle className="size-4" />}
            >
              {ticket.rejectionReason}
            </Notice>
          ) : (
            <KitchenOrderActions
              ticket={ticket}
              onTransition={transition}
              onReject={() => setRejecting(true)}
            />
          )}
          <Notice tone="neutral" icon={<IconInfoCircle className="size-4" />}>
            Kitchen never records payment or closes a table visit.
          </Notice>
        </section>
      </div>
      <div
        ref={feedbackRef}
        role="status"
        aria-atomic="true"
        tabIndex={-1}
        className="outline-none"
      >
        {feedback && (
          <Notice tone="success" icon={<IconCheck className="size-4" />}>
            {feedback}
          </Notice>
        )}
      </div>
      <KitchenRejectDialog
        key={rejecting ? ticket.id : "closed"}
        ticket={workspaceActive && rejecting ? ticket : undefined}
        returnFocus={feedbackRef}
        onClose={() => setRejecting(false)}
        onConfirm={(current, reason) => {
          transition(current, "rejected", reason);
          setRejecting(false);
        }}
      />
    </div>
  );
}
