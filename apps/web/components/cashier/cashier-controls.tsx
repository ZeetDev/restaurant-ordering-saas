"use client";

import { useState } from "react";

import { IconInfoCircle, IconSearch } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Notice } from "@workspace/ui/components/notice";

import { useCashierPreview } from "./cashier-preview-provider";

export function CashierSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const { session } = useCashierPreview();
  const [open, setOpen] = useState(false);
  return (
    <label className="grid min-w-0 gap-2 text-xs font-semibold text-muted-foreground">
      {label}
      <Select
        open={open && session === "active"}
        onOpenChange={setOpen}
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger className="w-full text-foreground" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function CashierEmpty({
  title,
  description,
  onReset,
}: {
  title: string;
  description: string;
  onReset?: () => void;
}) {
  return (
    <div className="grid justify-items-center gap-3 px-5 py-14 text-center">
      <IconSearch className="size-7 text-muted-foreground" aria-hidden="true" />
      <h3 className="text-heading font-semibold">{title}</h3>
      <p className="max-w-prose text-sm/6 text-muted-foreground">{description}</p>
      {onReset && (
        <Button variant="outline" onClick={onReset}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

export function CashierPreviewNotice() {
  return (
    <Notice tone="neutral" icon={<IconInfoCircle className="size-4" />}>
      Design preview · Fixed sample snapshot: 18 October 2026, 12:24 PM. Changes stay within this
      shared browser demo. Customer, floor staff and cashier use the same visits. Restore the shared
      demo from Bill Requests to start over.
    </Notice>
  );
}

export function downloadCashierFile(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
