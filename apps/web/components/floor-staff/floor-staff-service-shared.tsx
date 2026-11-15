"use client";

import { type ReactNode } from "react";
import Image from "next/image";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
// @icons check chef_hat done_all local_shipping room_service
import { Icon } from "@workspace/ui/components/m3e/icon";
import { formatMoney, roundMoney } from "@workspace/ui/lib/currency";

import { type CheckoutLine } from "@/lib/customer-checkout";

import { type FloorOrder } from "@/data/static/floor-staff-dashboard";
import { floorDeliveryItemImages } from "@/data/static/floor-staff-ready";

import { useFloorStaffPreview } from "./floor-staff-preview-provider";

export const formatFloorMoney = formatMoney;

export function FloorOrderItems({
  items,
  lines,
  className = "",
  size = "md",
}: {
  items: string;
  lines?: readonly CheckoutLine[];
  className?: string;
  size?: "md" | "lg";
}) {
  const large = size === "lg";
  const rows = lines?.length
    ? lines.map((line) => ({
        ...line,
        image: line.image || floorDeliveryItemImages[line.name],
      }))
    : items.split(" · ").map((item, index) => {
        const match = item.match(/^(\d+)\s*×\s*(.+)$/);
        const name = match?.[2] ?? item;
        return {
          id: `${index}-${item}`,
          name,
          image: floorDeliveryItemImages[name],
          quantity: match ? Number(match[1]) : undefined,
          selectedOptions: undefined,
        };
      });
  return (
    <ul aria-label="Order items" className={`space-y-2 ${className}`}>
      {rows.map((line, index) => {
        const { name, image, quantity, selectedOptions } = line;
        return (
          <li
            key={`${index}-${line.id}`}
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
              <span className="min-w-0 wrap-anywhere">
                <span className="block font-semibold">{name}</span>
                {!!selectedOptions?.length && (
                  <span className="mt-1 block text-xs/5 text-muted-foreground">
                    {selectedOptions.map((option) => `${option.group}: ${option.name}`).join(" · ")}
                  </span>
                )}
              </span>
            </span>
            {quantity !== undefined ? (
              <Badge variant={"outline"}>
                <span aria-hidden="true">× {quantity}</span>
                <span className="sr-only">Quantity {quantity}</span>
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
    <span className="relative inline-flex items-baseline tabular-nums">
      <span aria-hidden="true">
        ₹<SlidingNumber value={roundMoney(value)} locale="en-IN" useGrouping decimalPlaces={2} />
      </span>
      <span className="sr-only">{formatFloorMoney(value)}</span>
    </span>
  );
}

export function FloorPreviewNotice({ showFeedback = true }: { showFeedback?: boolean }) {
  const { online, feedback } = useFloorStaffPreview();
  return (
    <div className="space-y-3">
      {!online && (
        <NativeM3Alert variant={"tertiary"} role={"alert"}>
          {<Icon name="wifi_off" className="size-4" />}
          <NativeM3AlertTitle>{"Connection lost"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Your preview work is preserved. Reconnect to update orders, requests, or visits.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {showFeedback && feedback && (
        <NativeM3Alert variant={"default"} role={"status"}>
          {<Icon name="check" className="size-4" />}
          <NativeM3AlertDescription>{feedback.message}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
    </div>
  );
}

export function FloorEmpty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-muted">
        <Icon name="done_all" aria-hidden="true" className="size-6 text-primary" />
      </span>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm/6 text-muted-foreground">{children}</p>
    </div>
  );
}

export function FloorOrderStatus({ status }: { status: FloorOrder["status"] }) {
  const iconName =
    status === "Preparing"
      ? "chef_hat"
      : status === "Ready"
        ? "room_service"
        : status === "Served"
          ? "done_all"
          : status === "Picked up"
            ? "local_shipping"
            : "check";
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
        status === "Rejected"
          ? "destructive"
          : status === "Ready"
            ? "success"
            : status === "Preparing"
              ? "neutral"
              : "info",
      )}
    >
      <Icon name={iconName} aria-hidden="true" className="size-3.5" />
      {status}
    </Badge>
  );
}
