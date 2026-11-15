"use client";

import { useRef, useState } from "react";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
// @icons assignment notifications receipt_long restaurant table_restaurant
import { Icon } from "@workspace/ui/components/m3e/icon";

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
      icon: "receipt_long",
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
        icon: "table_restaurant",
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
      icon: "restaurant",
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
      icon: "notifications",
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
      <div className="flex flex-wrap items-center justify-between gap-3 text-body-medium text-muted-foreground">
        <p>Service snapshot · 18 October 2026</p>
        <Badge variant={"outline"}>
          <Icon name="info" aria-hidden="true" className="size-4" />
          Shared design preview
        </Badge>
      </div>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {[
          {
            label: "Orders in this service",
            value: state.orders.length,
            note: "Includes completed and rejected orders",
            icon: "assignment",
            money: false,
          },
          {
            label: "Sales recorded",
            value: summary.collected,
            note: "Confirmed payments in the sample day",
            icon: "receipt_long",
            money: true,
          },
          {
            label: "Active tables",
            value: summary.tables.length,
            note: `Across ${state.tables.length} preview tables`,
            icon: "table_restaurant",
            money: false,
          },
          {
            label: "Visits with a balance",
            value: summary.unpaid.length,
            note: "Unpaid balances, including bills in settlement",
            icon: "receipt_long",
            money: false,
          },
        ].map((metric) => (
          <NativeM3Card key={metric.label} variant={"outlined"}>
            <NativeM3CardContent>
              <Icon
                name={metric.icon}
                aria-hidden="true"
                className="mt-1 size-5 shrink-0 text-muted-foreground"
              />
              <div className="min-w-0 flex-[1_1_10rem]">
                <dt className="text-body-medium text-muted-foreground">{metric.label}</dt>
                <dd className="mt-2 text-headline-small font-bold">
                  <AdminValue value={metric.value} money={metric.money} />
                </dd>
                <p className="mt-2 text-body-small text-muted-foreground">{metric.note}</p>
              </div>
            </NativeM3CardContent>
          </NativeM3Card>
        ))}
      </dl>
      {feedback && (
        <NativeM3Alert variant={"default"} role={"status"}>
          {<Icon name="check" className="size-5" />}
          <NativeM3AlertDescription>{feedback}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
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
                      className="group flex min-h-20 flex-wrap items-center gap-x-4 gap-y-2 rounded-md px-2 py-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:flex-nowrap"
                    >
                      <Icon
                        name={row.icon}
                        aria-hidden="true"
                        className="size-5 shrink-0 text-muted-foreground"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-label-large font-semibold">
                          {row.title}
                          <AdminActivityBadge ids={row.ids} />
                        </p>
                        <p className="mt-1 text-body-medium text-muted-foreground">{row.detail}</p>
                      </div>
                      <span className="ml-9 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary sm:ml-0">
                        {row.action}
                        <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
                      </span>
                    </Link>
                  </ActivityRecord>
                </li>
              ))}
            </ul>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Quick controls"
              description="Manage ordering for this sample service."
            />
            <ActivityRecord ids={["station:ordering"]}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
                <div>
                  <p className="text-label-large font-semibold">Customer ordering</p>
                  <p className="mt-1 text-body-small text-muted-foreground">
                    Affects Customer and staff-assisted orders.
                  </p>
                </div>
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
                            : "default")(orderingStatus !== "Open" ? "warning" : "success")}
                >
                  {orderingStatus !== "Open" ? (
                    <Icon name="pause" aria-hidden="true" className="size-3.5" />
                  ) : (
                    <Icon name="check" aria-hidden="true" className="size-3.5" />
                  )}
                  {orderingStatus}
                </Badge>
                <AdminActivityBadge ids={["station:ordering"]} interactive />
              </div>
            </ActivityRecord>
            <dl className="divide-y divide-border text-body-medium">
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
              <NativeM3Alert variant={"info"} role={"status"}>
                <NativeM3AlertDescription>
                  Customer QR ordering is disabled in Ordering & visit rules. The emergency pause
                  control does not enable that switch.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            )}
            <Button
              onClick={openOrderingConfirmation}
              variant={state.orderingPaused ? "default" : "outline"}
            >
              {state.orderingPaused ? (
                <Icon name="play_arrow" aria-hidden="true" />
              ) : (
                <Icon name="pause" aria-hidden="true" />
              )}
              {state.orderingPaused ? "Resume food submissions" : "Pause food submissions"}
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/kitchen/settings" />}
              variant={"ghost"}
            >
              <Icon name="notifications" aria-hidden="true" />
              Order sound & device settings
            </Button>
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Today’s simple totals"
              description="Recorded payments only. Pending and failed payments are excluded."
            />
            <dl className="grid grid-cols-1 gap-x-6 gap-y-5 @min-[16rem]:grid-cols-2">
              <div className="border-b border-border pb-4">
                <dt className="text-body-medium text-muted-foreground">Paid visits</dt>
                <dd className="mt-2 text-title-large font-bold">
                  <AdminValue value={summary.paidVisits} />
                </dd>
              </div>
              {summary.mix.map((entry) => (
                <div key={entry.label} className="border-b border-border pb-4">
                  <dt className="text-body-medium text-muted-foreground">{entry.label}</dt>
                  <dd className="mt-2 text-title-large font-bold">
                    <AdminValue value={entry.amount} money />
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-body-small text-muted-foreground">
              An order can be prepared before its visit is paid. Cashier confirms payment and closes
              the visit.
            </p>
            <Button
              nativeButton={false}
              render={<Link href="/cashier/payment-history" />}
              variant={"link"}
            >
              View payment history
              <Icon name="arrow_forward" aria-hidden="true" />
            </Button>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Setup checklist"
              description="Keep the remaining restaurant setup visible."
            >
              <Badge variant={"outline"}>
                <AdminValue value={completed} /> / <AdminValue value={adminSetupChecklist.length} />{" "}
                reviewed
              </Badge>
            </AdminPanelHeading>
            <ul className="divide-y divide-border">
              {adminSetupChecklist.map((entry) => (
                <li key={entry.label}>
                  <Link
                    href={entry.href}
                    className="flex min-h-16 flex-wrap items-center gap-3 rounded-md py-3 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Icon
                      name="check"
                      aria-hidden="true"
                      className={`size-5 shrink-0 ${entry.complete ? "text-on-secondary-container" : "text-muted-foreground"}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-label-large font-semibold">{entry.label}</span>
                      <span className="mt-1 block text-body-small text-muted-foreground">
                        {entry.detail}
                      </span>
                    </span>
                    <AdminActivityBadge ids={entry.activityIds} />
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
                                : "default")(entry.complete ? "success" : "neutral")}
                    >
                      {entry.complete ? "Reviewed" : "To review"}
                    </Badge>
                    <Icon name="arrow_forward" aria-hidden="true" className="size-4 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </NativeM3CardContent>
        </NativeM3Card>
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
            <DialogClose render={<Button variant={"outline"}></Button>}>Cancel</DialogClose>
            <Button onClick={changeOrdering}>
              {targetPaused ? "Pause ordering" : "Resume ordering"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
