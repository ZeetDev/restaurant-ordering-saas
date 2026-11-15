"use client";

import { useState } from "react";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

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
        <SelectTrigger aria-label={label}>
          <SelectValue></SelectValue>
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
      <Icon name="search" className="size-7 text-muted-foreground" aria-hidden="true" />
      <h3 className="text-title-large font-semibold">{title}</h3>
      <p className="max-w-prose text-sm/6 text-muted-foreground">{description}</p>
      {onReset && (
        <Button onClick={onReset} variant={"outline"}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

export function CashierPreviewNotice() {
  return (
    <NativeM3Alert variant={"default"} role={"status"}>
      {<Icon name="info" className="size-4" />}
      <NativeM3AlertDescription>
        Design preview · Fixed sample snapshot: 18 October 2026, 12:24 PM. Changes stay within this
        shared browser demo. Customer, floor staff and cashier use the same visits. Restore the
        shared demo from Bill Requests to start over.
      </NativeM3AlertDescription>
    </NativeM3Alert>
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
