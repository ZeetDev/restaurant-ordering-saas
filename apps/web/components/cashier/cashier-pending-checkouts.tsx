"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Badge as NativeM3Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox as NativeM3Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { CashierValue } from "./cashier-value";
import styles from "./cashier-workspace.module.css";

export function CashierPendingCheckouts() {
  const actorId = useDedicatedActor();
  const shared = useRestaurantPreview();
  const [selection, setSelection] = useState<{ checkoutId: string; visitId: string } | null>(null);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const active = shared.cashier.session === "active";
  const entries = Object.entries(shared.pendingCheckouts);
  const selected =
    selection && shared.pendingCheckouts[selection.checkoutId] === selection.visitId
      ? selection
      : null;
  const selectedCheckout = selected
    ? shared.pendingCheckoutDetails[selected.checkoutId]
    : undefined;
  const selectedPaid = selectedCheckout?.paymentStatus === "paid";

  if (!entries.length) return null;

  function resolveCheckout() {
    if (!selected || !active || !verified || selectedPaid) return;
    setError("");
    try {
      restaurantPreview.dispatch(
        {
          type: "resolveAbandonedCheckout",
          checkoutId: selected.checkoutId,
          visitId: selected.visitId,
          noPaymentReceived: true,
        },
        actorId ? { actorId, responsibility: "cashier" } : undefined,
      );
      setSelection(null);
      setVerified(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The checkout could not be cleared.");
    }
  }

  return (
    <section className={styles.section} aria-labelledby="pending-checkouts-heading">
      <h2 id="pending-checkouts-heading" className="text-title-large font-bold">
        Unfinished guest checkouts
      </h2>
      <p className="mt-2 text-sm/6 text-muted-foreground">
        Final billing is blocked for these visits until each checkout is sent as an order or
        verified as unpaid. Check the existing payment before taking another payment.
      </p>
      <ul className="mt-5 divide-y divide-border">
        {entries.map(([checkoutId, visitId]) => {
          const table = shared.tables.find((entry) => entry.visitId === visitId);
          const checkout = shared.pendingCheckoutDetails[checkoutId];
          const paid = checkout?.paymentStatus === "paid";
          return (
            <li key={checkoutId} className="py-5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-label-large font-semibold">
                    {table ? (
                      <>
                        Table <CashierValue value={table.number} />
                      </>
                    ) : (
                      "Table visit"
                    )}
                  </h3>
                  <p className="mt-1 text-xs break-all text-muted-foreground">{visitId}</p>
                  <p className="mt-1 text-xs break-all text-muted-foreground">
                    Checkout {checkoutId}
                  </p>
                </div>
                <div className="grid justify-items-end gap-2">
                  {checkout && (
                    <strong className="text-title-large tabular-nums">
                      <CashierValue value={checkout.total} money />
                    </strong>
                  )}
                  <NativeM3Badge
                    variant={
                      (
                        {
                          neutral: "outline",
                          brand: "default",
                          info: "secondary",
                          success: "secondary",
                          warning: "tertiary",
                          error: "destructive",
                        } as const
                      )[paid ? "success" : "warning"]
                    }
                  >
                    {paid ? "Paid · Order not sent" : "Payment needs verification"}
                  </NativeM3Badge>
                </div>
              </div>
              <p className="mt-3 text-sm break-all text-muted-foreground">
                {checkout?.paymentReference
                  ? `Payment reference: ${checkout.paymentReference}`
                  : "No payment reference saved. Verify the outcome with the guest."}
              </p>
              {checkout?.instructions && (
                <p className="mt-2 text-sm/6 wrap-anywhere">Order note: {checkout.instructions}</p>
              )}
              <p className="mt-3 text-sm/6 text-muted-foreground">
                {paid
                  ? "Payment is confirmed. Ask the guest to resume this checkout and send the paid order. Do not collect again."
                  : "Ask the guest to resume the checkout, or clear it only after verifying that no payment was received."}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {table?.number === 7 ? (
                  <Button
                    nativeButton={false}
                    render={<Link href="/r/spice-garden/checkout" />}
                    disabled={!active}
                    variant={"outline"}
                  >
                    Resume guest checkout
                  </Button>
                ) : (
                  <p className="text-sm/6 text-muted-foreground">
                    The guest must resume from their original table checkout.
                  </p>
                )}
                {!paid && (
                  <Button
                    disabled={!active}
                    onClick={() => {
                      setSelection({ checkoutId, visitId });
                      setVerified(false);
                      setError("");
                    }}
                    variant={"outline"}
                  >
                    Review unpaid checkout
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <Dialog
        open={!!selected && active}
        onOpenChange={(open) => {
          if (!open) {
            setSelection(null);
            setVerified(false);
            setError("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear this unpaid checkout?</DialogTitle>
            <DialogDescription>
              Verify with the guest and payment records first. This clears the unfinished preview
              checkout so final billing can continue. It records no payment or food order.
            </DialogDescription>
          </DialogHeader>
          {selectedPaid ? (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              {<Icon name="error" className="size-4" />}
              <NativeM3AlertDescription>
                Payment was confirmed while this review was open. Resume the paid checkout and send
                its order instead.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          ) : (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
              <NativeM3Checkbox
                checked={verified}
                onCheckedChange={(checked) => setVerified(checked)}
              />
              I verified no payment was received
            </label>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Keep checkout</DialogClose>
            <Button disabled={!verified || selectedPaid || !active} onClick={resolveCheckout}>
              Clear unpaid checkout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
