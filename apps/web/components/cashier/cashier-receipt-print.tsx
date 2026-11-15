"use client";

import { useState } from "react";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { useCashierPreview } from "./cashier-preview-provider";
import { CashierValue } from "./cashier-value";

/** Visual print feedback only. Never invoke a printer or a browser print dialog. */
export function CashierReceiptPrint({ receiptId }: { receiptId: string }) {
  const { preferences, receiptPrints } = useCashierPreview();
  const [duplicate, setDuplicate] = useState<{ copies: string; paperWidth: string } | null>(null);
  const automatic = receiptPrints[receiptId];
  if (!automatic && !preferences.showDuplicateReceipt) return null;
  return (
    <div className="space-y-3">
      {automatic && (
        <NativeM3Alert variant={"default"} role={"status"}>
          {<Icon name="print" className="size-4" />}
          <NativeM3AlertDescription>
            Automatic print preview ready: <CashierValue value={Number(automatic.copies)} />{" "}
            {automatic.copies === "1" ? "copy" : "copies"} · {automatic.paperWidth} paper. No
            physical receipt was printed.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {preferences.showDuplicateReceipt && (
        <Button
          onClick={() =>
            setDuplicate({ copies: preferences.receiptCopies, paperWidth: preferences.paperWidth })
          }
          variant={"outline"}
        >
          <Icon name="print" aria-hidden="true" />
          Prepare duplicate preview
        </Button>
      )}
      {duplicate && (
        <p role="status" className="text-sm/6 text-muted-foreground">
          Duplicate print preview ready: <CashierValue value={Number(duplicate.copies)} />{" "}
          {duplicate.copies === "1" ? "copy" : "copies"} · {duplicate.paperWidth} paper. No physical
          receipt was printed.
        </p>
      )}
    </div>
  );
}
