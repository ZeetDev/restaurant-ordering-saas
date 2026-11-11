"use client";

import { useState } from "react";

import { IconPrinter } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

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
        <Notice tone="neutral" icon={<IconPrinter className="size-4" />}>
          Automatic print preview ready: <CashierValue value={Number(automatic.copies)} />{" "}
          {automatic.copies === "1" ? "copy" : "copies"} · {automatic.paperWidth} paper. No physical
          receipt was printed.
        </Notice>
      )}
      {preferences.showDuplicateReceipt && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() =>
            setDuplicate({ copies: preferences.receiptCopies, paperWidth: preferences.paperWidth })
          }
        >
          <IconPrinter aria-hidden="true" />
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
