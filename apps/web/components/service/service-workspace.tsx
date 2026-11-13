"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";

import { IconArrowRight, IconMenu2, IconX } from "@tabler/icons-react";
import {
  ActivityBadge,
  ActivityProvider,
  useActivity,
  useActivityOpened,
} from "@workspace/ui/components/activity";
import { StaffAppShell } from "@workspace/ui/components/app-shell";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  NavigationDrawer,
  NavigationDrawerPanel,
  NavigationDrawerTrigger,
} from "@workspace/ui/components/navigation-drawer";
import { Notice } from "@workspace/ui/components/notice";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { StaffHeader } from "@workspace/ui/components/staff-header";
import { Surface } from "@workspace/ui/components/surface";

import { serviceActivity } from "@/lib/service-activity";
import { serviceAccess } from "@/lib/service-workspace";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { CashierBillRequests } from "@/components/cashier/cashier-bill-requests";
import { CashierCounterTokens } from "@/components/cashier/cashier-counter-tokens";
import { CashierPaymentHistory } from "@/components/cashier/cashier-payment-history";
import {
  CashierPreviewProvider,
  useCashierPreview,
} from "@/components/cashier/cashier-preview-provider";
import { CashierUnpaidVisits } from "@/components/cashier/cashier-unpaid-visits";
import { FloorStaffManualOrder } from "@/components/floor-staff/floor-staff-manual-order";
import {
  FloorStaffPreviewProvider,
  useFloorStaffPreview,
} from "@/components/floor-staff/floor-staff-preview-provider";
import { FloorStaffRequestsQueue } from "@/components/floor-staff/floor-staff-requests-queue";
import { FloorCount, FloorOrderStatus } from "@/components/floor-staff/floor-staff-service-shared";
import { FloorStaffTableVisit } from "@/components/floor-staff/floor-staff-table-visit";
import { KitchenAvailability } from "@/components/kitchen/kitchen-availability";
import { KitchenPreviewProvider } from "@/components/kitchen/kitchen-preview-provider";

import type { AdminStaffMember } from "@/data/static/admin-staff";
import { adminStaffRoles } from "@/data/static/admin-staff";
import { serviceSections } from "@/data/static/service-navigation";

import OperationLink from "./operation-navigation";
import { OperationNavigation } from "./operation-navigation";
import { ServiceOrders } from "./service-orders";
import { WorkspacePreference } from "./workspace-preference";

type Params = Record<string, string>;

export function ServiceWorkspace({ params }: { params: Params }) {
  const shared = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const member = shared.staff.find((row) => row.id === (params.staff ?? "aarav-owner"));
  if (!ready)
    return (
      <main
        className="mx-auto grid max-w-400 gap-6 p-5"
        role="status"
        aria-label="Loading service workspace"
      >
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </main>
    );
  if (!member || !serviceAccess(member).canUseService)
    return (
      <main className="mx-auto max-w-xl space-y-5 p-5 sm:p-8">
        <Notice tone="warning" title="Service access is unavailable">
          This preview account is inactive, needs account setup, or has no assigned service
          responsibilities. Ask the owner to review Staff & access.
        </Notice>
        <Button nativeButton={false} render={<Link href="/sign-in?preview=demo" />}>
          Back to sign in
        </Button>
      </main>
    );
  return (
    <OperationNavigation value={member.id}>
      <FloorStaffPreviewProvider key={member.id} actorId={member.id}>
        <CashierPreviewProvider actorId={member.id}>
          <KitchenPreviewProvider actorId={member.id}>
            <ActivityProvider
              scope={`preview:spice-garden:${member.id}:${member.role}:combined:main-outlet:${shared.epoch}`}
              events={serviceActivity(shared, member)}
            >
              <ServiceFrame member={member} params={params} />
            </ActivityProvider>
          </KitchenPreviewProvider>
        </CashierPreviewProvider>
      </FloorStaffPreviewProvider>
    </OperationNavigation>
  );
}

function ServiceFrame({ member, params }: { member: AdminStaffMember; params: Params }) {
  const access = serviceAccess(member);
  const floor = useFloorStaffPreview();
  const cashier = useCashierPreview();
  const { unseen } = useActivity();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [opening, setOpening] = useState(0);
  const section = params.section ?? "orders";
  const allowed = serviceSections.filter(
    (item) => !item.responsibility || access[item.responsibility],
  );
  const selected = allowed.find((item) => item.id === section);
  const role = adminStaffRoles.find((row) => row.value === member.role)!;
  const href = (id: string) => `/service?${new URLSearchParams({ staff: member.id, section: id })}`;

  function navigation() {
    return (
      <div className="flex min-h-full flex-col p-5 text-sidebar-foreground">
        <div className="pt-4 pb-6">
          <p className="text-title font-bold">Service</p>
          <p className="mt-2 text-sm text-sidebar-foreground/80">Spice Garden · Main Outlet</p>
          <p className="mt-3 text-caption text-sidebar-foreground/80">
            {member.name} · {role.label}
          </p>
        </div>
        <nav aria-label="Combined service navigation" className="grid gap-1">
          {allowed.map((item) => {
            const count = unseen.filter((event) => event.groups.includes(item.group)).length;
            return (
              <Link
                key={item.id}
                href={href(item.id)}
                aria-current={section === item.id ? "page" : undefined}
                onClick={() => {
                  setDrawerOpen(false);
                  setOpening((value) => value + 1);
                }}
                className={`flex min-h-12 items-center justify-between gap-2 rounded-control px-4 py-3 text-label outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring ${section === item.id ? "bg-sidebar-accent font-bold" : ""}`}
              >
                <span>{item.label}</span>
                <ActivityBadge count={count} label={`unseen ${item.label.toLowerCase()} updates`} />
              </Link>
            );
          })}
        </nav>
        <div className="mt-6 grid gap-3 border-t border-sidebar-border pt-5">
          {access.manage && (
            <Link
              href={`/admin?staff=${encodeURIComponent(member.id)}`}
              className="flex min-h-12 items-center justify-between gap-2 rounded-control px-4 text-label outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            >
              Manage restaurant
              <IconArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
          <Link
            href="/demo"
            className="flex min-h-12 items-center rounded-control px-4 text-label outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            All demo workspaces
          </Link>
          <p className="px-4 text-caption text-sidebar-foreground/80">
            Combined and dedicated panels share this browser’s demo service.
          </p>
        </div>
      </div>
    );
  }

  return (
    <NavigationDrawer open={drawerOpen} onOpenChange={setDrawerOpen}>
      <a
        href="#service-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-control bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to content
      </a>
      <StaffAppShell
        className="[--staff-sidebar-width:17.5rem] [&>aside]:border-sidebar-border [&>aside]:bg-sidebar"
        sidebar={navigation()}
        header={
          <StaffHeader
            title="Service workspace"
            description="The work you handle, together in one place."
            navigationTrigger={
              <NavigationDrawerTrigger
                label={
                  unseen.length
                    ? "Open service navigation, new activity"
                    : "Open service navigation"
                }
              >
                <span className="relative">
                  <IconMenu2 aria-hidden="true" className="size-5" />
                  <span className="absolute -top-1 -right-1">
                    <ActivityBadge compact count={unseen.length} label="unseen service updates" />
                  </span>
                </span>
              </NavigationDrawerTrigger>
            }
            context={
              <>
                <Badge variant="neutral">Connected design preview</Badge>
                <Badge variant="info">{access.responsibilities.join(" · ")}</Badge>
              </>
            }
            actions={
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={href("preferences")} />}
              >
                Change workspace
              </Button>
            }
          />
        }
      >
        <div
          id="service-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-400 min-w-0 space-y-6 p-5 outline-none sm:p-6 lg:p-8"
        >
          {!floor.online && (
            <Notice tone="warning" role="status" title="Connection lost">
              Reconnect to continue. Your saved orders and drafts stay in this browser.
            </Notice>
          )}
          {floor.feedback && (
            <p role="status" className="text-body text-muted-foreground">
              {floor.feedback.message}
            </p>
          )}
          {!selected ? (
            <Notice tone="warning" title="This responsibility isn’t assigned to you">
              Choose one of your available work areas. Changing your workspace preference does not
              change your access.
              <Button className="mt-4" nativeButton={false} render={<Link href={href("orders")} />}>
                View orders
              </Button>
            </Notice>
          ) : (
            <>
              <div
                className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border pb-4 text-body text-muted-foreground"
                aria-label="Current workload"
              >
                <span>
                  <FloorCount
                    value={
                      floor.orders.filter((order) => !["Served", "Rejected"].includes(order.status))
                        .length
                    }
                  />{" "}
                  active orders
                </span>
                {access.floor && (
                  <span>
                    <FloorCount value={floor.requestCount} /> open guest requests
                  </span>
                )}
                {access.cashier && (
                  <span>
                    <FloorCount value={cashier.billCount} /> bills with Cashier
                  </span>
                )}
              </div>
              {section === "orders" && (
                <ServiceOrders staffId={member.id} orderId={params.order} opening={opening} />
              )}
              {section === "tables" && access.floor && (
                <ServiceTables table={params.table} opening={opening} />
              )}
              {section === "requests" && access.floor && <FloorStaffRequestsQueue />}
              {section === "manual" && access.floor && <FloorStaffManualOrder />}
              {["bills", "unpaid", "counter", "history"].includes(section) && access.cashier && (
                <CashierAccess>
                  <div className="min-w-0 [&>div]:p-0">
                    {section === "bills" && <CashierBillRequests initialBillId={params.bill} />}
                    {section === "unpaid" && <CashierUnpaidVisits initialVisitId={params.visit} />}
                    {section === "counter" && (
                      <CashierCounterTokens initialTokenId={params.token} />
                    )}
                    {section === "history" && (
                      <CashierPaymentHistory initialReceiptId={params.receipt} />
                    )}
                  </div>
                </CashierAccess>
              )}
              {section === "availability" && access.kitchen && <KitchenAvailability />}
              {section === "preferences" && (
                <section className="max-w-3xl space-y-6">
                  <WorkspacePreference
                    restaurantId="spice-garden"
                    userId={member.id}
                    role={member.role}
                    defaultView="dedicated"
                  />
                  <h2 className="text-heading font-bold">Open a dedicated panel</h2>
                  <p className="text-body text-muted-foreground">
                    Your preferred view changes where you start. Both views remain available and
                    share the same service.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {access.kitchen && (
                      <Button
                        variant="outline"
                        nativeButton={false}
                        render={<Link href={`/kitchen?staff=${encodeURIComponent(member.id)}`} />}
                      >
                        Kitchen
                      </Button>
                    )}
                    {access.floor && (
                      <Button
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link href={`/floor-staff?staff=${encodeURIComponent(member.id)}`} />
                        }
                      >
                        Floor service
                      </Button>
                    )}
                    {access.cashier && (
                      <Button
                        variant="outline"
                        nativeButton={false}
                        render={<Link href={`/cashier?staff=${encodeURIComponent(member.id)}`} />}
                      >
                        Cashier
                      </Button>
                    )}
                    {access.manage && (
                      <Button
                        variant="outline"
                        nativeButton={false}
                        render={<Link href={`/admin?staff=${encodeURIComponent(member.id)}`} />}
                      >
                        Restaurant admin
                      </Button>
                    )}
                  </div>
                  <Notice title="Your assigned responsibilities">
                    {access.responsibilities.join(", ")}. The owner can change assignments in Staff
                    & access. These controls preview access; live authentication is not connected.
                  </Notice>
                </section>
              )}
            </>
          )}
          <p className="border-t border-border pt-4 text-caption text-muted-foreground">
            Design preview only. No action sends a real order, payment, service request or device
            command.
          </p>
        </div>
      </StaffAppShell>
      <NavigationDrawerPanel
        title="Service navigation"
        closeLabel="Close service navigation"
        closeIcon={<IconX aria-hidden="true" className="size-5" />}
      >
        {navigation()}
      </NavigationDrawerPanel>
    </NavigationDrawer>
  );
}

function CashierAccess({ children }: { children: ReactNode }) {
  const cashier = useCashierPreview();
  if (cashier.session !== "active")
    return (
      <Notice tone="warning" title="Cashier station is locked">
        Your bills and drafts are preserved.
        <Button className="mt-4" onClick={() => cashier.setSession("active")}>
          Unlock preview station
        </Button>
      </Notice>
    );
  return children;
}

function ServiceTables({ table: tableParam, opening }: { table?: string; opening: number }) {
  const { tables, orders } = useFloorStaffPreview();
  const { events } = useActivity();
  const tableNumber = tableParam ? Number(tableParam) : undefined;
  useActivityOpened(
    tableParam
      ? []
      : events.filter((event) => event.id.startsWith("visit:")).map((event) => event.id),
    `service-tables:${tableParam ?? "all"}:${opening}`,
  );
  const table = tables.find((row) => row.number === tableNumber);
  if (tableParam)
    return (
      <div className="space-y-5">
        <Button
          variant="outline"
          nativeButton={false}
          render={<OperationLink href="/floor-staff" />}
        >
          Back to tables
        </Button>
        <FloorStaffTableVisit
          key={`${tableNumber}:${table?.visitId ?? "free"}`}
          tableNumber={tableNumber ?? 0}
        />
      </div>
    );
  return (
    <section aria-labelledby="service-tables-heading" className="space-y-5">
      <div>
        <h2 id="service-tables-heading" className="text-title font-bold">
          Tables & visits
        </h2>
        <p className="mt-2 text-body text-muted-foreground">
          Open a table to start a visit, add an order, manage guest requests or review its bill.
        </p>
      </div>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tables.map((entry) => (
          <Surface key={entry.number} variant="flat" className="min-w-0">
            <OperationLink
              href={`/floor-staff/tables/${entry.number}`}
              className="block rounded-inset outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-heading font-bold">{entry.name || `Table ${entry.number}`}</h3>
                <Badge
                  variant={entry.enabled === false ? "neutral" : entry.visitId ? "info" : "success"}
                >
                  {entry.enabled === false ? "Disabled" : entry.visitId ? "Occupied" : "Free"}
                </Badge>
              </div>
              <p className="mt-3 text-body text-muted-foreground">
                {entry.visitId
                  ? `${entry.guests} guests · ${entry.bill === "settling" ? "With Cashier" : entry.bill === "requested" ? "Bill requested" : "Ordering open"}`
                  : `${entry.seats} seats`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {orders
                  .filter(
                    (order) =>
                      order.visitId === entry.visitId &&
                      !["Served", "Rejected"].includes(order.status),
                  )
                  .slice(0, 3)
                  .map((order) => (
                    <FloorOrderStatus key={order.id} status={order.status} />
                  ))}
              </div>
              <span className="mt-4 inline-flex min-h-11 items-center gap-2 text-label font-semibold text-primary">
                Open table
                <IconArrowRight aria-hidden="true" className="size-4" />
              </span>
              <TableActivity number={entry.number} />
            </OperationLink>
          </Surface>
        ))}
      </div>
    </section>
  );
}

function TableActivity({ number }: { number: number }) {
  const { unseen } = useActivity();
  return (
    <ActivityBadge
      count={unseen.filter((event) => event.groups.includes(`table:${number}`)).length}
      label={`unseen Table ${number} updates`}
    />
  );
}
