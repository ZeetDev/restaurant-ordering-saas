import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

import type { CustomerOrder } from "./customer-checkout";
import type { CustomerVisit } from "./customer-visit";

/** Preview revisions describe meaningful content, never elapsed time. */
export function customerActivity(
  orders: readonly CustomerOrder[],
  visit: CustomerVisit,
): ActivityEvent[] {
  const request = visit.lastServiceRequest;
  return [
    ...orders.map((order) => ({
      id: `order:${order.orderId}`,
      revision: `${order.revision ?? 0}:${order.status}:${order.paymentStatus}:${order.refundStatus ?? ""}`,
      groups: ["orders"],
    })),
    ...(visit.visitId
      ? [
          {
            id: `bill:${visit.visitId}`,
            revision: `${visit.billRevision ?? 0}:${visit.billStatus}:${visit.status}:${orders.filter((order) => !["awaiting-staff", "rejected"].includes(order.status)).reduce((sum, order) => sum + order.total, 0)}:${orders.filter((order) => order.paymentStatus === "paid" && order.status !== "rejected").reduce((sum, order) => sum + order.total, 0)}`,
            groups: ["bill"],
          },
        ]
      : []),
    ...(request
      ? [
          {
            id: `request:${request.id}`,
            revision: String(request.revision ?? !!request.completed),
            groups: ["service"],
          },
        ]
      : []),
  ];
}
