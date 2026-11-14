"use client";

import { type ReactNode, useId } from "react";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { formatMoney, roundMoney } from "@workspace/ui/lib/currency";

export const adminMoney = formatMoney;

export function AdminValue({ value, money = false }: { value: number; money?: boolean }) {
  return (
    <span className="relative inline-flex items-baseline tabular-nums">
      <span aria-hidden="true" className="inline-flex items-baseline tabular-nums">
        {money && "₹"}
        <SlidingNumber
          value={money ? roundMoney(value) : value}
          locale="en-IN"
          useGrouping
          decimalPlaces={money ? 2 : undefined}
        />
      </span>
      <span className="sr-only">{money ? adminMoney(value) : value}</span>
    </span>
  );
}

export function AdminSelect({
  label,
  value,
  options,
  onChange,
  invalid,
  describedBy,
  id: suppliedId,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  id?: string;
}) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return (
    <div className="grid min-w-0 gap-2">
      <label id={`${id}-label`} htmlFor={id} className="text-label-large font-semibold">
        {label}
      </label>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger
          id={id}
          aria-labelledby={`${id}-label`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        >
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
    </div>
  );
}

export function AdminRule({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-3"
    >
      <span className="min-w-0">
        <span className="block text-label-large font-semibold">{label}</span>
        <span className="mt-1 block text-body-small text-muted-foreground">{description}</span>
      </span>
      <span className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end">
        <Switch id={id} disabled={disabled} checked={checked} onCheckedChange={onChange}></Switch>
      </span>
    </label>
  );
}

export function AdminPanelHeading({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-title-large font-bold">{title}</h2>
        {description && (
          <p className="mt-1.5 max-w-prose text-body-medium text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}
