"use client";

import {
  IconAlertCircle,
  IconCheck,
  IconChefHat,
  IconClipboardList,
  IconInfoCircle,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";

import { type KitchenStatus, type KitchenTicket } from "@/data/static/kitchen-queue";

import styles from "./kitchen-queue.module.css";

export function TicketStatus({ ticket }: { ticket: KitchenTicket }) {
  const status = ticket.status;
  const Icon =
    status === "ready"
      ? IconCheck
      : status === "preparing"
        ? IconChefHat
        : status === "accepted"
          ? IconCheck
          : status === "rejected"
            ? IconAlertCircle
            : IconClipboardList;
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
                : "default")(
        status === "ready"
          ? "success"
          : status === "rejected"
            ? "destructive"
            : status === "preparing" || status === "accepted"
              ? "warning"
              : "info",
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {status === "new"
        ? "New order"
        : status === "picked-up"
          ? "Picked up"
          : status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

export function TicketItems({
  ticket,
  detailed = false,
}: {
  ticket: KitchenTicket;
  detailed?: boolean;
}) {
  return (
    <ul className={styles.items}>
      {ticket.items.map((item, index) => (
        <li key={`${item.name}:${index}`}>
          <div className={styles.item}>
            <span className="shrink-0 font-semibold tabular-nums">{item.quantity} ×</span>
            <div className="min-w-0 flex-1 wrap-anywhere">
              <span className="font-medium">{item.name}</span>
              {detailed && item.variant && (
                <p className="mt-1 text-body-small text-muted-foreground">{item.variant}</p>
              )}
            </div>
          </div>
          {item.note && (
            <div className={styles.note}>
              <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="sr-only">Preparation note for {item.name}: </span>
                {item.note}
              </span>
            </div>
          )}
        </li>
      ))}
      {ticket.note && (
        <li className={styles.note}>
          <IconInfoCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{ticket.note}</span>
        </li>
      )}
    </ul>
  );
}

export function KitchenOrderActions({
  ticket,
  onTransition,
  onReject,
}: {
  ticket: KitchenTicket;
  onTransition: (ticket: KitchenTicket, next: KitchenStatus) => void;
  onReject: (ticket: KitchenTicket) => void;
}) {
  if (ticket.status === "new")
    return (
      <div className={styles.actions}>
        <Button
          aria-label={`Accept order ${ticket.id}`}
          onClick={() => onTransition(ticket, "accepted")}
        >
          <IconCheck aria-hidden="true" className="size-4" />
          Accept
        </Button>
        <Button
          aria-label={`Reject order ${ticket.id}`}
          onClick={() => onReject(ticket)}
          variant={"outline"}
        >
          Reject
        </Button>
      </div>
    );
  if (ticket.status === "accepted")
    return (
      <Button
        aria-label={`Start preparing order ${ticket.id}`}
        onClick={() => onTransition(ticket, "preparing")}
        variant={"filled"}
      >
        <IconChefHat aria-hidden="true" className="size-4" />
        Start preparing
      </Button>
    );
  if (ticket.status === "preparing")
    return (
      <Button
        aria-label={`Mark order ${ticket.id} ready`}
        onClick={() => onTransition(ticket, "ready")}
        variant={"filled"}
      >
        <IconCheck aria-hidden="true" className="size-4" />
        Mark ready
      </Button>
    );
  return (
    <div className="flex min-h-10 items-center justify-center gap-2 rounded-md bg-secondary-container px-3 py-2 text-center text-sm font-medium text-on-secondary-container">
      <IconToolsKitchen2 aria-hidden="true" className="size-4 shrink-0" />
      {ticket.status === "picked-up"
        ? "Picked up by floor staff"
        : ticket.status === "served"
          ? "Served at the table"
          : "Waiting for floor pickup"}
    </div>
  );
}
