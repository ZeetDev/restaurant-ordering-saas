"use client";

import { Badge } from "@workspace/ui/components/m3e/badge";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { serviceExample } from "@/data/static/public-site";

export function ServiceExample() {
  return (
    <div className="min-w-0 rounded-2xl bg-secondary-container p-4 sm:p-7">
      <Tabs defaultValue="guest">
        <TabsList aria-label="Explore a sample table visit">
          <TabsTrigger value="guest">
            <Icon name="qr_code_2" aria-hidden="true" className="size-4" />
            Guest
          </TabsTrigger>
          <TabsTrigger value="kitchen">
            <Icon name="chef_hat" aria-hidden="true" className="size-4" />
            Kitchen
          </TabsTrigger>
          <TabsTrigger value="bill">
            <Icon name="receipt_long" aria-hidden="true" className="size-4" />
            Bill
          </TabsTrigger>
        </TabsList>
        <div className="mt-5 min-h-72 rounded-md bg-card p-5 sm:p-7">
          <TabsContent value="guest">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-headline-small font-bold">{serviceExample.table}</h2>
                <p className="mt-1 text-body-medium text-muted-foreground">
                  {serviceExample.visit}
                </p>
              </div>
              <Badge variant={"secondary"}>Order placed</Badge>
            </div>
            <ul className="mt-7 divide-y divide-border">
              {serviceExample.items.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 py-4 text-body-medium"
                >
                  <span>
                    {item.quantity} × {item.name}
                  </span>
                  <span className="font-semibold tabular-nums">₹{item.quantity * item.price}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-body-small text-muted-foreground">
              One order, shared with the team.
            </p>
          </TabsContent>
          <TabsContent value="kitchen">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-headline-small font-bold">Kitchen ticket</h2>
                <p className="mt-1 text-body-medium text-muted-foreground">
                  {serviceExample.table} · Dine-in
                </p>
              </div>
              <Badge variant={"tertiary"}>Preparing</Badge>
            </div>
            <ul className="mt-7 divide-y divide-border">
              {serviceExample.items.map((item) => (
                <li key={item.name} className="py-4 text-body-medium font-semibold">
                  {item.quantity} × {item.name}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-body-small text-muted-foreground">
              When food is ready, floor staff takes over.
            </p>
          </TabsContent>
          <TabsContent value="bill">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-headline-small font-bold">Table bill</h2>
                <p className="mt-1 text-body-medium text-muted-foreground">
                  {serviceExample.table} · Visit summary
                </p>
              </div>
              <Badge variant={"outline"}>Open visit</Badge>
            </div>
            <dl className="mt-9 grid gap-5 text-body-medium">
              <div className="flex justify-between gap-3">
                <dt>Item subtotal</dt>
                <dd className="tabular-nums">₹{serviceExample.subtotal}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border pt-5 text-title-large font-bold">
                <dt>Before taxes & fees</dt>
                <dd className="tabular-nums">₹{serviceExample.subtotal}</dd>
              </div>
            </dl>
            <p className="mt-6 text-body-small text-muted-foreground">
              Cashier reviews the final bill and confirms payment.
            </p>
          </TabsContent>
        </div>
      </Tabs>
      <p className="mt-4 text-center text-body-small text-muted-foreground">
        An illustrative table visit · Explore each step
      </p>
    </div>
  );
}
