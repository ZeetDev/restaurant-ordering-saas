"use client";

import { useState } from "react";
import Link from "next/link";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { useCustomerVisit } from "@/lib/customer-cart";
import { useCustomerServiceDraft } from "@/lib/customer-service";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { guestServiceTemplates } from "@/data/static/guest-services";

import { CustomerActivityBadge, useCustomerIdentity } from "./customer-activity";
import { CustomerBottomBar } from "./customer-bottom-bar";
import { CustomerStateScreen } from "./customer-state-screen";
import { CustomerTopBar } from "./customer-top-bar";
import { GuestServiceCatalog } from "./guest-service-catalog";

export function CustomerServiceScreen({
  restaurantSlug,
  initialServiceId,
}: {
  restaurantSlug: string;
  initialServiceId?: string;
}) {
  const { drafts, updateDrafts } = useCustomerServiceDraft(restaurantSlug);
  const [presenting, setPresenting] = useState<{ id: string; label: string; message: string }>();
  const [selectedId, setSelectedId] = useState(initialServiceId);
  const haptics = useHaptics();
  const rules = useRestaurantPreview().adminSetupDrafts.rules.value;
  const gallery = restaurantSlug === "checkout-preview";
  const { tableLabel } = useCustomerIdentity();
  const { ready, visit, updateVisit } = useCustomerVisit(restaurantSlug);
  const request = ready ? visit.lastServiceRequest : undefined;
  const base = `/r/${restaurantSlug}`;
  const navigation = <CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="service" />;
  useActivityOpened(
    request ? [`request:${request.id}`] : [],
    `customer-service:${restaurantSlug}:${request?.id ?? "form"}`,
  );

  if (request) {
    return (
      <CustomerStateScreen
        actions={
          <>
            <Button
              onClick={() => {
                setSelectedId(undefined);
                updateVisit({ lastServiceRequest: undefined });
                haptics.feedback("tap");
              }}
            >
              Make another request
            </Button>
            <Button
              nativeButton={false}
              role="link"
              render={<Link href={base} />}
              variant="outline"
            >
              Back to menu
            </Button>
          </>
        }
        bottomNavigation={navigation}
        description={
          request.completed
            ? "Your table team has completed this request."
            : "Your table team has been notified."
        }
        icon={<Icon name="check" size={32} />}
        statusLabel={request.completed ? "Request completed" : "Request sent"}
        title={request.label}
        tone="success"
      >
        <CustomerActivityBadge group="service" interactive />
        {request.message ? (
          <Typography variant="B2" className="wrap-anywhere whitespace-pre-wrap">
            {request.message}
          </Typography>
        ) : null}
      </CustomerStateScreen>
    );
  }

  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell
        header={<CustomerTopBar restaurantSlug={restaurantSlug} cartSource="service" />}
        bottomNavigation={navigation}
      >
        <div className="space-y-5 px-4 pt-5 pb-7 min-[375px]:px-5 sm:px-6 sm:pt-6">
          {presenting ? (
            <section aria-labelledby="service-presentation-title" className="space-y-3">
              <Typography as="h1" id="service-presentation-title" variant="H1">
                Show this to staff
              </Typography>
              <div className="grid gap-2 rounded-3xl bg-primary-container p-5 text-on-primary-container">
                <Typography variant="S3">{tableLabel}</Typography>
                <Typography as="h2" variant="S1">
                  {presenting.label}
                </Typography>
                {presenting.message ? (
                  <Typography variant="B2" className="wrap-anywhere whitespace-pre-wrap">
                    {presenting.message}
                  </Typography>
                ) : null}
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedId(presenting.id);
                  setPresenting(undefined);
                  haptics.feedback("selection");
                }}
              >
                <Icon name="arrow_back" />
                Change request
              </Button>
            </section>
          ) : (
            <>
              <section aria-labelledby="guest-services" className="space-y-3">
                <Typography as="h1" id="guest-services" variant="H1">
                  Table service
                </Typography>
                {rules.message ? (
                  <Typography variant="B2" tone="muted">
                    {rules.message}
                  </Typography>
                ) : !customerDesignPreview ? (
                  <Typography variant="B2" tone="muted">
                    Choose a service and show the request to your table team.
                  </Typography>
                ) : null}
                <GuestServiceCatalog
                  catalog={{
                    enabled: gallery || rules.serviceRequests,
                    services: [...guestServiceTemplates],
                  }}
                  drafts={drafts}
                  updateDrafts={updateDrafts}
                  initialServiceId={selectedId}
                  showToStaff={!customerDesignPreview}
                  send={async (service, details) => {
                    if (!customerDesignPreview) {
                      setPresenting({ id: service.id, ...details });
                      return;
                    }
                    const submitted = await customerVisitAdapter.sendServiceRequest({
                      restaurantSlug,
                      optionId: service.id,
                      ...details,
                    });
                    updateVisit({ lastServiceRequest: submitted });
                    haptics.feedback("success");
                  }}
                />
                {customerDesignPreview ? (
                  <Typography variant="Caption" tone="muted">
                    Demo requests are simulated.
                  </Typography>
                ) : null}
              </section>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container p-4">
                <div className="flex items-center gap-3">
                  <Icon name="tune" />
                  <div className="min-w-0">
                    <Typography as="label" htmlFor="customer-haptics" variant="S2">
                      Haptics
                    </Typography>
                    <Typography variant="Caption" tone="muted">
                      Tactile feedback on supported devices
                    </Typography>
                  </div>
                </div>
                <Switch
                  id="customer-haptics"
                  icons
                  checked={haptics.enabled}
                  onCheckedChange={haptics.setEnabled}
                />
              </div>
            </>
          )}
        </div>
      </CustomerAppShell>
    </div>
  );
}
