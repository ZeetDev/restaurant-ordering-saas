"use client";

import { useRef, useState } from "react";

import {
  IconArrowRight,
  IconBell,
  IconCheck,
  IconClipboardList,
  IconInfoCircle,
  IconPlayerPause,
  IconPlayerPlay,
  IconReceipt,
  IconTable,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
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
import { Notice } from "@workspace/ui/components/notice";
import { Surface } from "@workspace/ui/components/surface";

import { adminReviewSteps } from "@/lib/admin-configuration";
import { adminDashboardSummary, adminOrderingStatus } from "@/lib/admin-dashboard";
import { cashierBalance } from "@/lib/cashier-bills";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { AdminActivityBadge } from "./admin-activity";
import { AdminPanelHeading, AdminValue } from "./admin-ui";

export function AdminDashboard() {
  const state = useRestaurantPreview();
  const orderingStatus = adminOrderingStatus(state);
  const ready = useRestaurantPreviewReady();
  const summary = adminDashboardSummary(state);
  const { acknowledge } = useActivity();
  const [confirm, setConfirm] = useState(false);
  const [feedback, setFeedback] = useState("");
  const submitted = useRef(false);
  const [targetPaused, setTargetPaused] = useState(false);
  const attention = [
    ...summary.billRequests.slice(0, 2).map((bill) => ({
      id: bill.id,
      title: `Table ${bill.table}`,
      detail: (
        <>
          {state.tables.find((table) => table.visitId === bill.visit)?.bill === "requested"
            ? "Awaiting Floor handoff"
            : "With Cashier"}{" "}
          · <AdminValue value={cashierBalance(bill)} money />
        </>
      ),
      action:
        state.tables.find((table) => table.visitId === bill.visit)?.bill === "requested"
          ? "Review Floor handoff"
          : "Review in Cashier",
      href:
        state.tables.find((table) => table.visitId === bill.visit)?.bill === "requested"
          ? `/floor-staff/tables/${bill.table}`
          : `/cashier/bill-requests?bill=${encodeURIComponent(bill.id)}`,
      icon: IconReceipt,
      ids: [bill.id],
    })),
    ...summary.unpaid
      .filter((bill) => !bill.billRequested)
      .sort((a, b) => b.visitMinutes - a.visitMinutes)
      .slice(0, 1)
      .map((bill) => ({
        id: `visit:${bill.visit}`,
        title: `Table ${bill.table}`,
        detail: "Open visit with an unpaid balance",
        action: "Review visit",
        href: `/floor-staff/tables/${bill.table}`,
        icon: IconTable,
        ids: [],
      })),
    {
      id: "kitchen",
      title: "Kitchen orders",
      detail: (
        <>
          <AdminValue value={summary.waitingOrders.length} /> awaiting Kitchen acceptance
        </>
      ),
      action: "Open queue",
      href: "/kitchen",
      icon: IconToolsKitchen2,
      ids: summary.waitingOrders.map((order) => `order:${order.id}`),
    },
    {
      id: "requests",
      title: "Service requests",
      detail: (
        <>
          <AdminValue value={summary.requests.length} /> open guest requests
        </>
      ),
      action: "Open requests",
      href: "/floor-staff/service-requests",
      icon: IconBell,
      ids: summary.requests.map((request) => `request:${request.id}`),
    },
  ];
  useActivityOpened(
    ready ? [...attention.flatMap((row) => row.ids), "station:ordering"] : [],
    `admin-dashboard:${ready}`,
  );
  const adminSetupChecklist = adminReviewSteps(state).map((step) => ({
    label: step.title,
    detail: step.description,
    href: step.href,
    complete: step.reviewed,
    activityIds: step.activityIds,
  }));
  const completed = adminSetupChecklist.filter((entry) => entry.complete).length;

  function openOrderingConfirmation() {
    submitted.current = false;
    setTargetPaused(!restaurantPreview.getSnapshot().orderingPaused);
    setConfirm(true);
  }
  function changeOrdering() {
    if (submitted.current) return;
    submitted.current = true;
    acknowledge(["station:ordering"]);
    restaurantPreview.dispatch({ type: "ordering", paused: targetPaused });
    setFeedback(
      targetPaused
        ? "Customer ordering paused in the shared preview. Existing tickets remain available to prepare and serve."
        : "Customer ordering resumed in the shared preview.",
    );
    setConfirm(false);
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-body text-muted-foreground">
        <p>Service snapshot · 18 October 2026</p>
        <Badge
          variant="neutral"
          className="h-auto min-h-6 max-w-full flex-wrap py-1 whitespace-normal"
        >
          <IconInfoCircle aria-hidden="true" className="size-4" />
          Shared design preview
        </Badge>
      </div>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {[
          {
            label: "Orders in this service",
            value: state.orders.length,
            note: "Includes completed and rejected orders",
            icon: IconClipboardList,
            money: false,
          },
          {
            label: "Sales recorded",
            value: summary.collected,
            note: "Confirmed payments in the sample day",
            icon: IconReceipt,
            money: true,
          },
          {
            label: "Active tables",
            value: summary.tables.length,
            note: `Across ${state.tables.length} preview tables`,
            icon: IconTable,
            money: false,
          },
          {
            label: "Visits with a balance",
            value: summary.unpaid.length,
            note: "Unpaid balances, including bills in settlement",
            icon: IconReceipt,
            money: false,
          },
        ].map((metric) => (
          <Surface
            key={metric.label}
            variant="flat"
            className="flex min-w-0 flex-wrap items-start gap-4"
          >
            <metric.icon
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 text-muted-foreground"
            />
            <div className="min-w-0 flex-[1_1_10rem]">
              <dt className="text-body text-muted-foreground">{metric.label}</dt>
              <dd className="mt-2 text-title font-bold">
                <AdminValue value={metric.value} money={metric.money} />
              </dd>
              <p className="mt-2 text-caption text-muted-foreground">{metric.note}</p>
            </div>
          </Surface>
        ))}
      </dl>
      {feedback && (
        <Notice tone="success" icon={<IconCheck className="size-5" />} role="status">
          {feedback}
        </Notice>
      )}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)]">
        <Surface variant="flat">
          <AdminPanelHeading
            title="Live operations"
            description="What needs attention in the shared service preview."
          >
            <AdminActivityBadge ids={attention.flatMap((row) => row.ids)} interactive count />
          </AdminPanelHeading>
          <ul className="divide-y divide-border">
            {attention.map((row) => (
              <li key={row.id}>
                <ActivityRecord ids={row.ids}>
                  <Link
                    href={row.href}
                    className="group flex min-h-20 flex-wrap items-center gap-x-4 gap-y-2 rounded-inset px-2 py-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:flex-nowrap"
                  >
                    <row.icon
                      aria-hidden="true"
                      className="size-5 shrink-0 text-muted-foreground"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-label font-semibold">
                        {row.title}
                        <AdminActivityBadge ids={row.ids} />
                      </p>
                      <p className="mt-1 text-body text-muted-foreground">{row.detail}</p>
                    </div>
                    <span className="ml-9 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary sm:ml-0">
                      {row.action}
                      <IconArrowRight aria-hidden="true" className="size-4" />
                    </span>
                  </Link>
                </ActivityRecord>
              </li>
            ))}
          </ul>
        </Surface>
        <Surface variant="flat">
          <AdminPanelHeading
            title="Quick controls"
            description="Manage ordering for this sample service."
          />
          <ActivityRecord ids={["station:ordering"]}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
              <div>
                <p className="text-label font-semibold">Customer ordering</p>
                <p className="mt-1 text-caption text-muted-foreground">
                  Affects Customer and staff-assisted orders.
                </p>
              </div>
              <Badge variant={orderingStatus !== "Open" ? "warning" : "success"}>
                {orderingStatus !== "Open" ? (
                  <IconPlayerPause aria-hidden="true" className="size-3.5" />
                ) : (
                  <IconCheck aria-hidden="true" className="size-3.5" />
                )}
                {orderingStatus}
              </Badge>
              <AdminActivityBadge ids={["station:ordering"]} interactive />
            </div>
          </ActivityRecord>
          <dl className="divide-y divide-border text-body">
            <div className="flex flex-wrap justify-between gap-2 py-4">
              <dt>Kitchen station</dt>
              <dd className="text-muted-foreground">Preview device</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 py-4">
              <dt>Menu sync</dt>
              <dd className="text-muted-foreground">Shared in this browser</dd>
            </div>
          </dl>
          {!state.adminSetupDrafts.rules.value.customerOrdering && (
            <Notice tone="info" className="my-4">
              Customer QR ordering is disabled in Ordering & visit rules. The emergency pause
              control does not enable that switch.
            </Notice>
          )}
          <Button
            className="mt-2 h-auto min-h-(--height-md) w-full py-3 wrap-anywhere whitespace-normal"
            variant={state.orderingPaused ? "default" : "outline"}
            onClick={openOrderingConfirmation}
          >
            {state.orderingPaused ? (
              <IconPlayerPlay aria-hidden="true" />
            ) : (
              <IconPlayerPause aria-hidden="true" />
            )}
            {state.orderingPaused ? "Resume food submissions" : "Pause food submissions"}
          </Button>
          <Button
            className="mt-3 h-auto min-h-(--height-md) w-full py-3 wrap-anywhere whitespace-normal"
            variant="ghost"
            nativeButton={false}
            render={<Link href="/kitchen/settings" />}
          >
            <IconBell aria-hidden="true" />
            Order sound & device settings
          </Button>
        </Surface>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <Surface variant="flat" className="@container">
          <AdminPanelHeading
            title="Today’s simple totals"
            description="Recorded payments only. Pending and failed payments are excluded."
          />
          <dl className="grid grid-cols-1 gap-x-6 gap-y-5 @min-[16rem]:grid-cols-2">
            <div className="border-b border-border pb-4">
              <dt className="text-body text-muted-foreground">Paid visits</dt>
              <dd className="mt-2 text-heading font-bold">
                <AdminValue value={summary.paidVisits} />
              </dd>
            </div>
            {summary.mix.map((entry) => (
              <div key={entry.label} className="border-b border-border pb-4">
                <dt className="text-body text-muted-foreground">{entry.label}</dt>
                <dd className="mt-2 text-heading font-bold">
                  <AdminValue value={entry.amount} money />
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-caption text-muted-foreground">
            An order can be prepared before its visit is paid. Cashier confirms payment and closes
            the visit.
          </p>
          <Button
            variant="link"
            className="mt-2 h-auto min-h-(--height-md) max-w-full px-0 py-3 wrap-anywhere whitespace-normal"
            nativeButton={false}
            render={<Link href="/cashier/payment-history" />}
          >
            View payment history
            <IconArrowRight aria-hidden="true" />
          </Button>
        </Surface>
        <Surface variant="flat">
          <AdminPanelHeading
            title="Setup checklist"
            description="Keep the remaining restaurant setup visible."
          >
            <Badge variant="neutral">
              <AdminValue value={completed} /> / <AdminValue value={adminSetupChecklist.length} />{" "}
              reviewed
            </Badge>
          </AdminPanelHeading>
          <ul className="divide-y divide-border">
            {adminSetupChecklist.map((entry) => (
              <li key={entry.label}>
                <Link
                  href={entry.href}
                  className="flex min-h-16 flex-wrap items-center gap-3 rounded-inset py-3 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <IconCheck
                    aria-hidden="true"
                    className={`size-5 shrink-0 ${entry.complete ? "text-restaurant-success-ink" : "text-muted-foreground"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-label font-semibold">{entry.label}</span>
                    <span className="mt-1 block text-caption text-muted-foreground">
                      {entry.detail}
                    </span>
                  </span>
                  <AdminActivityBadge ids={entry.activityIds} />
                  <Badge variant={entry.complete ? "success" : "neutral"}>
                    {entry.complete ? "Reviewed" : "To review"}
                  </Badge>
                  <IconArrowRight aria-hidden="true" className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </Surface>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {targetPaused ? "Pause customer ordering?" : "Resume customer ordering?"}
            </DialogTitle>
            <DialogDescription>
              {targetPaused
                ? "New Customer and Floor Staff orders will be blocked in the shared preview. Existing kitchen tickets, guest requests and payment collection can continue."
                : "Guests and Floor Staff can place new preview orders for open table visits again."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button onClick={changeOrdering}>
              {targetPaused ? "Pause ordering" : "Resume ordering"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
