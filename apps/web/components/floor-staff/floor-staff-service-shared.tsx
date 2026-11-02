"use client";

import { type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  IconArrowUpRight,
  IconCheck,
  IconChecks,
  IconChefHat,
  IconClockHour3,
  IconHotelService,
  IconInfoCircle,
  IconTruck,
  IconWifiOff,
} from "@tabler/icons-react";
import { ActivityRecord } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";

import type { FloorOrder } from "@/data/static/floor-staff-dashboard";
import { floorDeliveryItemImages } from "@/data/static/floor-staff-ready";

import { FloorActivityBadge } from "./floor-staff-activity";
import { useFloorStaffPreview } from "./floor-staff-preview-provider";

export const formatFloorMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export function FloorOrderItems({
  items,
  className = "",
  size = "md",
}: {
  items: string;
  className?: string;
  size?: "md" | "lg";
}) {
  const large = size === "lg";
  return (
    <ul aria-label="Order items" className={`space-y-2 ${className}`}>
      {items.split(" · ").map((item, index) => {
        const match = item.match(/^(\d+)\s*×\s*(.+)$/);
        const name = match?.[2] ?? item;
        const image = floorDeliveryItemImages[name];
        return (
          <li
            key={`${index}-${item}`}
            className={`flex items-center justify-between gap-3 ${large ? "text-base/6" : "text-sm/6"}`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2.5">
              {image ? (
                <Image
                  src={image}
                  alt=""
                  width={large ? 48 : 36}
                  height={large ? 48 : 36}
                  sizes={large ? "48px" : "36px"}
                  draggable={false}
                  className={`pointer-events-none shrink-0 object-contain select-none ${large ? "size-12" : "size-9"}`}
                />
              ) : null}
              <span className="min-w-0 font-semibold wrap-anywhere">{name}</span>
            </span>
            {match ? (
              <Badge
                variant="neutral"
                size={large ? "lg" : "default"}
                className={`shrink-0 bg-muted text-foreground tabular-nums dark:bg-muted dark:text-foreground ${large ? "text-sm" : "text-xs"}`}
              >
                <span aria-hidden="true">× {match[1]}</span>
                <span className="sr-only">Quantity {match[1]}</span>
              </Badge>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function FloorCount({ value }: { value: number }) {
  return (
    <>
      <span aria-hidden="true">
        <SlidingNumber value={value} />
      </span>
      <span className="sr-only">{value}</span>
    </>
  );
}

export function FloorMoney({ value }: { value: number }) {
  return (
    <>
      <span aria-hidden="true">
        ₹<SlidingNumber value={value} locale="en-IN" useGrouping />
      </span>
      <span className="sr-only">{formatFloorMoney(value)}</span>
    </>
  );
}

export function FloorPreviewNotice({ showFeedback = true }: { showFeedback?: boolean }) {
  const { online, feedback } = useFloorStaffPreview();
  return (
    <div className="space-y-3">
      {!online && (
        <Notice
          tone="warning"
          role="alert"
          icon={<IconWifiOff className="size-4" />}
          title="Connection lost"
        >
          Your preview work is preserved. Reconnect to update orders, requests, or visits.
        </Notice>
      )}
      {showFeedback && feedback && (
        <Notice tone="success" role="status" icon={<IconCheck className="size-4" />}>
          {feedback.message}
        </Notice>
      )}
    </div>
  );
}

export function FloorEmpty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-muted">
        <IconChecks aria-hidden="true" className="size-6 text-primary" />
      </span>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm/6 text-muted-foreground">{children}</p>
    </div>
  );
}

export function FloorOrderStatus({ status }: { status: FloorOrder["status"] }) {
  const Icon =
    status === "Preparing"
      ? IconChefHat
      : status === "Ready"
        ? IconHotelService
        : status === "Served"
          ? IconChecks
          : status === "Picked up"
            ? IconTruck
            : IconCheck;
  return (
    <Badge
      size="lg"
      variant={status === "Ready" ? "success" : status === "Preparing" ? "neutral" : "info"}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {status}
    </Badge>
  );
}

export function FloorOrderRecord({
  order,
  showTable = false,
}: {
  order: FloorOrder;
  showTable?: boolean;
}) {
  const { advanceOrder, online } = useFloorStaffPreview();
  return (
    <ActivityRecord ids={[`order:${order.id}`]}>
      <article aria-label={`Order ${order.id}, Table ${order.table}`} className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {showTable && (
              <Link
                href={`/floor-staff/tables/${order.table}`}
                className="mb-1 inline-flex min-h-11 items-center gap-2 text-lg font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                Table {order.table}
                <IconArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            )}
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              #{order.id} <FloorActivityBadge id={`order:${order.id}`} interactive />
            </h3>
          </div>
          <FloorOrderStatus status={order.status} />
        </div>
        <ul className="mt-4 space-y-2 text-sm/6">
          {order.items.split(" · ").map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        {order.note && (
          <p className="mt-4 flex items-start gap-2 rounded-inset bg-restaurant-warning-soft p-3 text-sm/6 text-restaurant-warning-ink">
            <IconInfoCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
            <span>
              <span className="font-semibold">Kitchen note: </span>
              {order.note}
            </span>
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="space-y-1">
            <p className="font-semibold tabular-nums">{formatFloorMoney(order.total)}</p>
            {order.status === "Ready" && (
              <p className="flex items-center gap-1.5 text-xs/5 text-muted-foreground">
                <IconClockHour3 aria-hidden="true" className="size-3.5" />
                Ready {order.readyMinutes} min ago
              </p>
            )}
            {order.status === "Picked up" && (
              <p className="text-xs/5 text-muted-foreground">On the way to the table</p>
            )}
            {(order.status === "Accepted" || order.status === "Preparing") && (
              <p className="text-xs/5 text-muted-foreground">Waiting for kitchen</p>
            )}
          </div>
          {(order.status === "Ready" || order.status === "Picked up") && (
            <Button
              disabled={!online}
              onClick={() => advanceOrder(order.id)}
              aria-label={`${order.status === "Ready" ? "Pick up" : "Mark served"} order ${order.id} for Table ${order.table}`}
            >
              {order.status === "Ready" ? (
                <IconHotelService aria-hidden="true" />
              ) : (
                <IconChecks aria-hidden="true" />
              )}
              {order.status === "Ready" ? "Pick up order" : "Mark served"}
            </Button>
          )}
          {order.status === "Served" && (
            <span className="flex items-center gap-2 text-sm text-restaurant-success-ink">
              <IconChecks aria-hidden="true" className="size-4" />
              Delivered to table
            </span>
          )}
        </div>
      </article>
    </ActivityRecord>
  );
}
