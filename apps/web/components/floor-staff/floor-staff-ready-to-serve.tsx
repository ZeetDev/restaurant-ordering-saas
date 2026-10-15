"use client";

import { type CSSProperties, useState } from "react";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import { ArrowRight, CheckCheck, HandPlatter, Search, X } from "lucide-react";

import { useFloorStaffPreview } from "./floor-staff-preview-provider";
import {
  FloorCount,
  FloorEmpty,
  FloorOrderRecord,
  FloorPreviewNotice,
} from "./floor-staff-service-shared";

export function FloorStaffReadyToServe() {
  const { orders } = useFloorStaffPreview();
  const [status, setStatus] = useState("Ready");
  const [search, setSearch] = useState("");
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/^table\s*/, "");
  const visible = orders
    .filter(
      (order) =>
        order.status === status &&
        (!query ||
          String(order.table) === query ||
          order.id.toLowerCase().includes(query) ||
          order.items.toLowerCase().includes(query)),
    )
    .sort((a, b) => b.readyMinutes - a.readyMinutes);

  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8">
      <FloorPreviewNotice />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-title font-bold">From kitchen to table</h2>
          <p className="mt-1 text-sm/6 text-muted-foreground">
            Collect the oldest ready orders first. Mark served once they reach the guests.
          </p>
        </div>
        <Badge variant="neutral" className="w-fit gap-2 px-3 py-2">
          <HandPlatter aria-hidden="true" className="size-4" />
          Floor A
        </Badge>
      </div>
      <div
        aria-label="Service workflow"
        className="flex flex-wrap items-center gap-3 rounded-inset border border-border bg-card px-5 py-4 text-sm"
      >
        <span className="flex items-center gap-2 font-semibold text-restaurant-success-ink">
          <HandPlatter aria-hidden="true" className="size-4" />
          Ready
        </span>
        <ArrowRight aria-hidden="true" className="size-4 text-muted-foreground" />
        <span>Picked up</span>
        <ArrowRight aria-hidden="true" className="size-4 text-muted-foreground" />
        <span className="flex items-center gap-2">
          <CheckCheck aria-hidden="true" className="size-4" />
          Served
        </span>
      </div>
      <Card className="rounded-card ring-border">
        <CardHeader>
          <CardTitle>
            <h2 className="text-heading font-bold">Service queue</h2>
          </CardTitle>
          <CardDescription>
            Kitchen controls preparation. Your next action starts when an order is ready.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={status} onValueChange={setStatus} className="gap-5">
            <div className="flex min-w-0 flex-col justify-between gap-4 2xl:flex-row">
              <TabsList
                size="sm"
                aria-label="Order service status"
                className="max-w-full self-start"
                style={{ "--control-padding": "0.5rem" } as CSSProperties}
              >
                {(["Ready", "Picked up", "Served"] as const).map((label) => (
                  <TabsTrigger key={label} value={label} className="gap-1.5">
                    {label}
                    <span className="inline-flex min-w-5 justify-center rounded-full bg-current/5 px-1.5">
                      <FloorCount value={orders.filter((order) => order.status === label).length} />
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
              <div className="relative w-full 2xl:max-w-sm">
                <label htmlFor="ready-order-search" className="sr-only">
                  Search by table, order, or item
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="ready-order-search"
                  placeholder="Search table, order, or item…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="pr-12 pl-11"
                />
                {search && (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="absolute top-1/2 right-1 -translate-y-1/2"
                    aria-label="Clear order search"
                    onClick={() => setSearch("")}
                  >
                    <X aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
            {(["Ready", "Picked up", "Served"] as const).map((label) => (
              <TabsContent key={label} value={label}>
                <div
                  role="status"
                  className="mb-4 flex items-center justify-between gap-3 text-sm text-muted-foreground"
                >
                  <span>
                    <FloorCount value={visible.length} />{" "}
                    {visible.length === 1 ? "order" : "orders"}
                    {search ? " found" : ` ${label.toLowerCase()}`}
                  </span>
                  {label === "Ready" && <span>Oldest ready first</span>}
                </div>
                {visible.length ? (
                  <div className="grid items-start gap-4 xl:grid-cols-2">
                    {visible.map((order) => (
                      <div
                        key={order.id}
                        className="overflow-hidden rounded-inset border border-border"
                      >
                        <FloorOrderRecord order={order} showTable />
                      </div>
                    ))}
                  </div>
                ) : (
                  <FloorEmpty
                    title={
                      search
                        ? "No matching orders"
                        : label === "Ready"
                          ? "All ready orders collected"
                          : label === "Picked up"
                            ? "No orders on the way"
                            : "No served orders yet"
                    }
                  >
                    {search
                      ? "Try a table number, order ID, or menu item, or clear your search."
                      : label === "Ready"
                        ? "New orders will appear here when the kitchen marks them ready. Check Picked up for orders awaiting delivery."
                        : label === "Picked up"
                          ? "Pick up a ready order, then return here to mark it served at the table."
                          : "Orders appear here after you mark them served."}
                    {search && (
                      <Button variant="outline" className="mt-4" onClick={() => setSearch("")}>
                        Clear search
                      </Button>
                    )}
                  </FloorEmpty>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
