import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { guestServiceTemplates } from "@/data/static/guest-services";

import { customerPreviewContext, isConnectedCustomerPreview } from "./customer-cart";
import type { CustomerServiceRequest, CustomerVisit } from "./customer-visit";
import { serviceArtworkPath } from "./guest-services";
import { restaurantPreview } from "./restaurant-preview";

/** Local interaction preview. Replace these methods with visit-scoped server
 * commands and live table updates when the restaurant API is connected. */
const visitPreview = process.env.NODE_ENV !== "production";

function assertAvailable() {
  // DESIGN PHASE: preserve the real-development guard for later restoration.
  if (customerDesignPreview) return;
  if (!visitPreview) {
    throw new Error(
      "Online table requests aren’t connected yet. Please ask a member of staff for help.",
    );
  }
  if (!navigator.onLine) {
    throw new Error("You’re offline. Reconnect and try again.");
  }
}

const pause = () =>
  customerDesignPreview
    ? Promise.resolve()
    : new Promise<void>((resolve) => window.setTimeout(resolve, 650));

export const customerVisitAdapter = {
  async sendServiceRequest(input: {
    restaurantSlug?: string;
    optionId: string;
    label: string;
    message: string;
  }): Promise<CustomerServiceRequest> {
    assertAvailable();
    await pause();
    assertAvailable();
    const request = {
      id: crypto.randomUUID(),
      optionId: input.optionId,
      label: input.label,
      message: input.message.trim(),
      sentAt: Date.now(),
    };
    if (input.restaurantSlug && isConnectedCustomerPreview(input.restaurantSlug)) {
      const { visitId, tableNumber } = customerPreviewContext(input.restaurantSlug);
      const existing = restaurantPreview
        .getSnapshot()
        .requests.find(
          (entry) =>
            entry.source === "Customer QR" &&
            entry.visitId === visitId &&
            !entry.completed &&
            entry.optionId === input.optionId &&
            entry.message === request.message,
        );
      if (existing)
        return {
          ...request,
          id: existing.id,
          label: existing.label,
          sentAt: existing.sentAt ?? request.sentAt,
        };
      const artwork = guestServiceTemplates.find(
        (service) => service.id === input.optionId,
      )?.artwork;
      restaurantPreview.dispatch({
        type: "request",
        request: {
          source: "Customer QR",
          id: request.id,
          optionId: request.optionId,
          sentAt: request.sentAt,
          visitId,
          table: tableNumber,
          label: request.label,
          message: request.message,
          image: serviceArtworkPath(artwork ?? "staff"),
          minutes: 0,
          completed: false,
        },
      });
    }
    return request;
  },

  async requestBill(
    restaurantSlug?: string,
  ): Promise<Pick<CustomerVisit, "billStatus" | "billRequestedAt">> {
    assertAvailable();
    if (restaurantSlug && isConnectedCustomerPreview(restaurantSlug))
      restaurantPreview.dispatch({
        type: "requestBill",
        visitId: customerPreviewContext(restaurantSlug).visitId,
      });
    await pause();
    assertAvailable();
    return { billStatus: "requested", billRequestedAt: Date.now() };
  },

  async checkBill(visit: CustomerVisit, restaurantSlug?: string): Promise<Partial<CustomerVisit>> {
    if (restaurantSlug && isConnectedCustomerPreview(restaurantSlug)) return {};
    // Explicit preview clicks advance the design; no timer invents settlement.
    if (customerDesignPreview)
      return visit.billStatus === "requested"
        ? { billStatus: "settling" }
        : { billStatus: "paid", status: "complete" };
    assertAvailable();
    await pause();
    assertAvailable();
    if (!visit.billRequestedAt) {
      throw new Error("We couldn’t find a bill request. Please ask your table team for help.");
    }
    const elapsed = Date.now() - visit.billRequestedAt;
    if (elapsed < 3500) return { billStatus: "requested" };
    if (elapsed < 7000) return { billStatus: "settling" };
    return { billStatus: "paid", status: "complete", completedAt: Date.now() };
  },

  async checkVisit(visit: CustomerVisit, restaurantSlug?: string): Promise<Partial<CustomerVisit>> {
    if (restaurantSlug && isConnectedCustomerPreview(restaurantSlug)) return {};
    // DESIGN PHASE: one click finishes the reset fixture and reveals the menu.
    // A real table reset must remain server-authorized when preview mode is disabled.
    if (customerDesignPreview && visit.status === "resetting")
      return {
        status: "active",
        billStatus: "idle",
        billRequestedAt: undefined,
        completedAt: undefined,
      };
    assertAvailable();
    await pause();
    assertAvailable();
    return visit;
  },
};
