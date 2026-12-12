"use client";

import { useId } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

type SingleSelectFilterProps<Value extends string> = {
  label: string;
  placeholder: string;
  icon: string;
  options: readonly { value: Value; label: string; disabled?: boolean }[];
  value: Value | null;
  onValueChange: (value: Value) => void;
  disabled?: boolean;
};

export function SingleSelectFilter<Value extends string>({
  label,
  placeholder,
  icon,
  options,
  value,
  onValueChange,
  disabled,
}: SingleSelectFilterProps<Value>) {
  const valueId = useId();

  return (
    <div className="min-w-0 w-full">
      <Select<Value>
        items={options}
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next === null || next === value) return;
          hapticFeedback("selection");
          onValueChange(next);
        }}
      >
        <SelectTrigger
          className="w-full"
          label={label}
          aria-label={label}
          aria-describedby={valueId}
          leadingIcon={<Icon name={icon} />}
        >
          <SelectValue id={valueId} placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
