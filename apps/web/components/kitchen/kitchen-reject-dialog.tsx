"use client";

import { type RefObject, useId, useRef, useState } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Textarea } from "@workspace/ui/components/m3e/textarea";

import { PreviewReference } from "@/components/preview-reference";

import { kitchenRejectionReasons, type KitchenTicket } from "@/data/static/kitchen-queue";

export function KitchenRejectDialog({
  ticket,
  onClose,
  onConfirm,
  returnFocus,
}: {
  ticket: KitchenTicket | undefined;
  onClose: () => void;
  onConfirm: (ticket: KitchenTicket, reason: string) => void;
  returnFocus?: RefObject<HTMLElement | null>;
}) {
  const formId = useId();
  const [reason, setReason] = useState("");
  const [otherReason, setOtherReason] = useState("");
  const [error, setError] = useState("");
  const rejectionSubmitted = useRef(false);
  return (
    <Dialog
      open={Boolean(ticket)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {ticket && (
        <DialogContent
          finalFocus={() =>
            document.getElementById("kitchen-connection-title") ??
            document.getElementById("kitchen-session-title") ??
            (rejectionSubmitted.current ? (returnFocus?.current ?? true) : true)
          }
        >
          <DialogHeader>
            <DialogTitle>
              Reject order #<PreviewReference id={ticket.id} />?
            </DialogTitle>
            <DialogDescription>
              Table {String(ticket.table).padStart(2, "0")} · This removes the sample ticket from
              the active queue. Choose a reason before confirming.
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault();
              const rejectionReason =
                reason === "other"
                  ? otherReason.trim()
                  : kitchenRejectionReasons.find((option) => option.value === reason)?.label;
              if (!rejectionReason) {
                setError(
                  reason === "other"
                    ? "Enter a short reason for rejecting this ticket."
                    : "Choose a reason for rejecting this ticket.",
                );
                return;
              }
              rejectionSubmitted.current = true;
              onConfirm(ticket, rejectionReason);
              onClose();
            }}
          >
            <div className="grid gap-2">
              <label id={`${formId}-label`} className="text-label-large">
                Reject reason <span className="text-muted-foreground">(required)</span>
              </label>
              <Select
                items={kitchenRejectionReasons}
                value={reason || null}
                onValueChange={(value) => {
                  setReason(value ?? "");
                  setError("");
                }}
              >
                <SelectTrigger
                  aria-labelledby={`${formId}-label`}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${formId}-error` : undefined}
                >
                  <SelectValue placeholder="Choose a reason"></SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {kitchenRejectionReasons.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {reason === "other" && (
              <div className="grid gap-2">
                <label htmlFor={`${formId}-reason`} className="text-label-large">
                  Reason details
                </label>
                <Textarea
                  id={`${formId}-reason`}
                  value={otherReason}
                  maxLength={240}
                  onChange={(event) => setOtherReason(event.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${formId}-error` : undefined}
                  placeholder="Explain why this order cannot be prepared…"
                ></Textarea>
              </div>
            )}
            {error && (
              <p id={`${formId}-error`} role="alert" className="text-sm text-on-error-container">
                {error}
              </p>
            )}
            <DialogFooter>
              <DialogClose render={<Button type="button" variant={"outline"}></Button>}>
                Keep order
              </DialogClose>
              <Button type="submit" variant={"destructive"}>
                Reject sample order
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
