/** Keep reused operational details inside the combined workspace. No business state lives in URLs. */
export function serviceOperationHref(href: string, staffId: string) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, "https://preview.invalid");
  const sections: Record<string, string> = {
    "/floor-staff": "tables",
    "/floor-staff/service-requests": "requests",
    "/floor-staff/ready-to-serve": "orders",
    "/floor-staff/bill-handoff": "tables",
    "/floor-staff/manual-order": "manual",
    "/cashier": "bills",
    "/cashier/bill-requests": "bills",
    "/cashier/unpaid-visits": "unpaid",
    "/cashier/counter-tokens": "counter",
    "/cashier/payment-history": "history",
    "/kitchen": "orders",
    "/kitchen/availability": "availability",
  };
  let section = sections[url.pathname];
  const table = url.pathname.match(/^\/floor-staff\/tables\/(\d+)$/)?.[1];
  const order = url.pathname.match(/^\/kitchen\/orders\/([^/]+)$/)?.[1];
  if (table) section = "tables";
  if (order) section = "orders";
  if (!section) return href;
  const query = new URLSearchParams({ staff: staffId, section });
  for (const field of ["bill", "token", "receipt", "visit"]) {
    const value = url.searchParams.get(field);
    if (value) query.set(field, value);
  }
  if (table) query.set("table", table);
  if (order) {
    try {
      query.set("order", decodeURIComponent(order));
    } catch {
      return href;
    }
  }
  return `/service?${query}${url.hash}`;
}
