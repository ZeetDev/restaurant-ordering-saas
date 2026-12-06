"use client";

import { createContext, type ReactNode, useContext } from "react";

import { ActivityBadge, ActivityProvider, useActivity } from "@workspace/ui/behavior/activity";

import { customerActivity } from "@/lib/customer-activity";
import { useCustomerCheckout, useCustomerMenu, useCustomerVisit } from "@/lib/customer-cart";
import { usePreviewActivityScope, useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { customerMenu } from "@/data/static/customer-menu";

const CustomerIdentityContext = createContext<{
  name: string;
  tableLabel: string;
  logo?: string;
}>({
  name: customerMenu.restaurant.name,
  tableLabel: customerMenu.restaurant.tableLabel,
});

export function useCustomerIdentity() {
  return useContext(CustomerIdentityContext);
}

export function CustomerActivityProvider({
  restaurantSlug,
  children,
}: {
  restaurantSlug: string;
  children: ReactNode;
}) {
  const { orders } = useCustomerCheckout(restaurantSlug);
  const { visit } = useCustomerVisit(restaurantSlug);
  const menu = useCustomerMenu(customerMenu, restaurantSlug);
  const { epoch } = useRestaurantPreview();
  const activityPrefix = usePreviewActivityScope();
  const events = customerActivity(orders, visit);
  return (
    <CustomerIdentityContext
      value={{
        name: menu.restaurant.name,
        tableLabel: menu.restaurant.tableLabel,
        logo: menu.restaurant.logo,
      }}
    >
      <ActivityProvider
        scope={`${activityPrefix}preview:spice-garden:demo-guest:customer:${epoch}:${visit.visitId ?? restaurantSlug}`}
        events={events}
      >
        {children}
      </ActivityProvider>
    </CustomerIdentityContext>
  );
}

export function CustomerActivityBadge({
  group,
  id,
  interactive = false,
  compact = false,
}: {
  group?: string;
  id?: string;
  interactive?: boolean;
  compact?: boolean;
}) {
  const { unseen, markSeen } = useActivity();
  const matching = unseen.filter((event) =>
    id ? event.id === id : group ? event.groups.includes(group) : true,
  );
  return (
    <ActivityBadge
      count={matching.length}
      label="unseen customer updates"
      compact={compact}
      onAcknowledge={interactive ? () => markSeen(matching) : undefined}
    ></ActivityBadge>
  );
}
