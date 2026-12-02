"use client";

import { useState } from "react";
import Link from "next/link";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent } from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { useCustomerVisit } from "@/lib/customer-cart";
import { useCustomerServiceDraft } from "@/lib/customer-service";
import { customerVisitAdapter } from "@/lib/customer-visit-adapter";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { CustomerAppShell } from "@/components/layout/app-shell";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";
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
  const { feedback } = useHaptics();
  const rules = useRestaurantPreview().adminSetupDrafts.rules.value;
  const gallery = restaurantSlug === "checkout-preview";
  const { tableLabel } = useCustomerIdentity();
  const { ready, visit, updateVisit } = useCustomerVisit(restaurantSlug);
  const request = ready ? visit.lastServiceRequest : undefined;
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
                feedback("tap");
              }}
            >
              Request something else
            </Button>
            <Button
              nativeButton={false}
              render={<Link href={`/r/${restaurantSlug}/bill`} />}
              variant="outline"
            >
              View table bill
            </Button>
          </>
        }
        description={
          request.completed
            ? "Your table team has completed this request."
            : "Your table team has been notified."
        }
        icon={<Icon name="check" className="size-9" />}
        statusLabel={request.completed ? "Request completed" : "Request sent"}
        title={
          request.completed ? `${request.label} · Completed` : `${request.label} is on the way`
        }
        tone="success"
      >
        <CustomerActivityBadge group="service" interactive />
        <p className="text-body-small wrap-anywhere whitespace-pre-wrap">
          {tableLabel}
          {request.message ? ` · ${request.message}` : ""}
        </p>
      </CustomerStateScreen>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/45">
      <CustomerAppShell
        header={
          <CustomerTopBar
            cartSource="service"
            restaurantName={customerMenu.restaurant.name}
            restaurantSlug={restaurantSlug}
            tableLabel={tableLabel}
            subtitle="Table service"
          />
        }
        bottomNavigation={
          <CustomerBottomBar restaurantSlug={restaurantSlug} activeItem="service" />
        }
      >
        <div className="mx-auto max-w-xl space-y-6 px-5 pt-6 pb-8 sm:px-6">
          {presenting ? (
            <section aria-labelledby="service-presentation-title" className="space-y-4">
              <h1 id="service-presentation-title" className="text-headline-small">
                Show this to our team
              </h1>
              <Card variant="outlined">
                <CardContent className="space-y-2">
                  <p className="text-label-large">{tableLabel}</p>
                  <p className="text-title-large">{presenting.label}</p>
                  {presenting.message && (
                    <p className="text-body-medium wrap-anywhere whitespace-pre-wrap">
                      {presenting.message}
                    </p>
                  )}
                </CardContent>
              </Card>
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedId(presenting.id);
                  setPresenting(undefined);
                  feedback("selection");
                }}
              >
                <Icon name="arrow_back" />
                Change request
              </Button>
            </section>
          ) : (
            <>
              <h1 className="text-headline-small-emphasized">Guest services</h1>
              {rules.message && (
                <p className="text-body-medium text-on-surface-variant">{rules.message}</p>
              )}
              <p className="text-body-small text-on-surface-variant">
                {customerDesignPreview
                  ? gallery
                    ? "Design preview"
                    : "Preview · Requests only go to the demo floor panel."
                  : "Choose a service and show your request to our team."}
              </p>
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
                  feedback("success");
                }}
              />
            </>
          )}
          <Button
            nativeButton={false}
            render={<Link href={`/r/${restaurantSlug}/bill`} />}
            variant="outline"
          >
            <Icon name="receipt_long" />
            View bill
          </Button>
        </div>
      </CustomerAppShell>
    </div>
  );
}
