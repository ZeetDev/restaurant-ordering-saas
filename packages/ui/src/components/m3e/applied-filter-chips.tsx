"use client";

import { type RefObject, useRef } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { InputChip } from "@workspace/ui/components/m3e/chip";

export type AppliedFilter = {
  id: string;
  label: string;
  onRemove: () => void;
};

type AppliedFilterChipsProps = {
  filters: readonly AppliedFilter[];
  fallbackFocus: RefObject<HTMLElement | null>;
  disabled?: boolean;
};

export function AppliedFilterChips({ filters, fallbackFocus, disabled }: AppliedFilterChipsProps) {
  const list = useRef<HTMLUListElement>(null);

  if (!filters.length) return null;

  return (
    <ul ref={list} aria-label="Applied filters" className="flex flex-wrap gap-2">
      {filters.map((filter, index) => (
        <li key={filter.id} className="max-w-full min-w-0">
          <InputChip
            className="max-w-full"
            inert={disabled}
            removeLabel={`Remove ${filter.label}`}
            onRemove={() => {
              const buttons = list.current?.querySelectorAll<HTMLButtonElement>("button");
              if (buttons?.[index] === document.activeElement) {
                (buttons?.[index + 1] ?? buttons?.[index - 1] ?? fallbackFocus.current)?.focus();
              }
              hapticFeedback("selection");
              filter.onRemove();
            }}
          >
            <span className="min-w-0 truncate">{filter.label}</span>
          </InputChip>
        </li>
      ))}
    </ul>
  );
}
