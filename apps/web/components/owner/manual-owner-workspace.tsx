"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { NavigationBar, NavigationBarItem } from "@workspace/ui/components/m3e/navigation";

import {
  manualOnboardingDestination,
  readBusinessDetailsDraft,
  readManualSetupDraft,
} from "@/lib/manual-setup-preview";
import { useOwnerSetup } from "@/lib/use-owner-setup";

import { AuthPreferences } from "@/components/auth/auth-interactions";
import { PageContainer } from "@/components/layout/page-container";
import { ProductBrand } from "@/components/public/product-brand";

import { manualWorkspaceSections, setupTeamRoles } from "@/data/static/manual-setup";

import { BusinessMoneyValue } from "./business-money-value";
import { SetupValue } from "./owner-setup-fields";
import { OwnerWorkspace } from "./owner-workspace";

const subscribe = () => () => {};

function WorkspaceContent({ section, allowLegacy }: { section: string; allowLegacy: boolean }) {
  const [saved] = useState(readManualSetupDraft);
  const [details] = useState(readBusinessDetailsDraft);
  const legacy = useOwnerSetup();
  const router = useRouter();
  const { feedback } = useHaptics();
  const value = saved.value;
  const showLegacy =
    allowLegacy && !details.name.trim() && !value.onboardingCompleted && !!legacy.state;
  const waiting = allowLegacy && !legacy.ready;
  useEffect(() => {
    if (!waiting && !showLegacy && !value.onboardingCompleted)
      router.replace(manualOnboardingDestination(value, details));
  }, [waiting, showLegacy, value, details, router]);
  if (waiting)
    return (
      <PageContainer as="main" className="py-10" role="status">
        Loading your workspace…
      </PageContainer>
    );
  if (showLegacy) return <OwnerWorkspace section={section === "team" ? "team" : "overview"} />;
  if (!value.onboardingCompleted)
    return (
      <PageContainer as="main" className="py-10" role="status">
        Continuing your onboarding…
      </PageContainer>
    );
  const current = manualWorkspaceSections.some((entry) => entry.id === section)
    ? section
    : "overview";
  const editStep =
    current === "business" ? "restaurant" : current === "overview" ? "review" : current;
  return (
    <div className="min-h-dvh bg-surface text-on-surface">
      <PageContainer as="header" className="flex flex-wrap items-center justify-between gap-4 py-5">
        <ProductBrand />
        <AuthPreferences />
      </PageContainer>
      <PageContainer as="main" className="space-y-8 py-6 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <h1 className="text-headline-large-emphasized wrap-anywhere">{details.name}</h1>
            <p className="mt-3 text-body-large text-on-surface-variant">Your restaurant panel</p>
          </div>
          <Button
            variant="outlined"
            nativeButton={false}
            render={<Link href={`/onboarding?step=${editStep}`} />}
            onClick={() => feedback("tap")}
          >
            {current === "overview"
              ? "Review settings"
              : `Edit ${current === "business" ? "restaurant" : current}`}
          </Button>
        </div>
        {saved.issue && (
          <p role="status" className="text-body-medium text-error">
            {saved.issue}
          </p>
        )}
        <NavigationBar aria-label="Restaurant panel">
          {manualWorkspaceSections.map((entry) => (
            <NavigationBarItem
              key={entry.id}
              icon={entry.icon}
              label={entry.label}
              active={current === entry.id}
              render={<Link href={`/workspace?setup=manual&section=${entry.id}`} />}
              onClick={() => feedback("selection")}
            />
          ))}
        </NavigationBar>
        {current === "overview" && (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section className="space-y-5 rounded-3xl bg-surface-container-low p-6 sm:p-8">
              <h2 className="text-title-large">Orders</h2>
              <div className="py-8">
                <Icon name="receipt_long" aria-hidden="true" className="mb-5 text-primary" />
                <h3 className="text-headline-small">No orders yet</h3>
                <p className="mt-3 max-w-prose text-body-large text-on-surface-variant">
                  Your menu and setup are saved. Orders will appear here once live customer ordering
                  is connected and enabled.
                </p>
              </div>
            </section>
            <section className="space-y-5" aria-labelledby="restaurant-snapshot">
              <h2 id="restaurant-snapshot" className="text-title-large">
                Your restaurant
              </h2>
              <dl className="divide-y divide-outline-variant">
                {[
                  ["Menu items", value.menu.length],
                  ["Tables", value.tableService ? value.tables.length : 0],
                  ["Team members planned", value.team.length],
                ].map(([label, count]) => (
                  <div key={label} className="flex justify-between gap-4 py-5">
                    <dt className="text-body-large">{label}</dt>
                    <dd className="text-title-large">
                      <SetupValue value={count as number} />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-body-medium text-on-surface-variant">
                {value.service.timezone} ·{" "}
                {value.tableService ? "Table service" : "Counter service"}
              </p>
            </section>
          </div>
        )}
        {current === "menu" && (
          <section aria-labelledby="panel-menu">
            <h2 id="panel-menu" className="text-title-large">
              Your menu · <SetupValue value={value.menu.length} />
            </h2>
            <ul className="mt-5 divide-y divide-outline-variant">
              {value.menu.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-4 py-5">
                  <div>
                    <h3 className="text-title-medium">{item.name}</h3>
                    <p className="mt-2 text-body-medium text-on-surface-variant">
                      {item.category} ·{" "}
                      {!item.details.visible
                        ? "Hidden"
                        : item.details.available
                          ? "Available"
                          : "Sold out"}
                    </p>
                  </div>
                  <BusinessMoneyValue amount={item.price} currency={details.currency} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {current === "tables" && (
          <section className="space-y-5">
            <h2 className="text-title-large">Tables</h2>
            {value.tableService ? (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {value.tables.map((table) => (
                  <li key={table.id} className="rounded-2xl bg-surface-container-low p-5">
                    <h3 className="text-title-medium">Table {table.number}</h3>
                    <p className="mt-2 text-body-medium text-on-surface-variant">
                      {table.seats} seats · No visit started
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body-large text-on-surface-variant">
                Counter service · Your restaurant does not use tables.
              </p>
            )}
          </section>
        )}
        {current === "team" && (
          <section className="space-y-5">
            <h2 className="text-title-large">Your team plan</h2>
            <p className="text-body-medium text-on-surface-variant">
              These are the people you added during setup. Invitations have not been sent.
            </p>
            {value.team.length ? (
              <ul className="divide-y divide-outline-variant">
                {value.team.map((member) => (
                  <li key={member.id} className="py-5">
                    <h3 className="text-title-medium">{member.name}</h3>
                    <p className="mt-2 text-body-medium wrap-anywhere text-on-surface-variant">
                      {member.email} ·{" "}
                      {setupTeamRoles.find((role) => role.value === member.role)?.label}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-body-large text-on-surface-variant">
                You’re starting on your own. Add your team whenever you’re ready.
              </p>
            )}
          </section>
        )}
        {current === "business" && (
          <section className="space-y-6">
            <h2 className="text-title-large">Restaurant information</h2>
            <dl className="grid gap-6 sm:grid-cols-2">
              {[
                ["Address", details.address],
                ["Phone", details.phone],
                ["Email", details.email || "Not provided"],
                ["Currency", details.currency],
                ["Timezone", value.service.timezone],
                [
                  "Payments",
                  value.billing.online
                    ? value.billing.counter
                      ? "Counter payment · Razorpay planned"
                      : "Razorpay planned · Not connected"
                    : "Pay at the counter",
                ],
              ].map(([label, text]) => (
                <div key={label}>
                  <dt className="text-label-medium text-on-surface-variant">{label}</dt>
                  <dd className="mt-2 text-body-large wrap-anywhere">{text}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="tonal"
                nativeButton={false}
                render={<Link href="/onboarding?step=services" />}
              >
                Guest services
              </Button>
              <Button
                variant="tonal"
                nativeButton={false}
                render={<Link href="/onboarding?step=service" />}
              >
                Service hours
              </Button>
              <Button
                variant="tonal"
                nativeButton={false}
                render={<Link href="/onboarding?step=billing" />}
              >
                Payment settings
              </Button>
            </div>
          </section>
        )}
        <p className="rounded-2xl bg-secondary-container p-5 text-body-medium text-on-secondary-container">
          Setup complete · Customer ordering is not live. This panel is a design preview; live
          orders, staff access and payments are not connected.
        </p>
      </PageContainer>
    </div>
  );
}

export function ManualOwnerWorkspace({
  section = "overview",
  allowLegacy = false,
}: {
  section?: string;
  allowLegacy?: boolean;
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!hydrated)
    return (
      <PageContainer as="main" className="py-10" role="status">
        Loading your restaurant panel…
      </PageContainer>
    );
  return <WorkspaceContent key={section} section={section} allowLegacy={allowLegacy} />;
}
