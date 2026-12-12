"use client";

import { type Ref, useImperativeHandle, useRef } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/m3e/input-group";

type ListSearchBarProps = {
  id?: string;
  label: string;
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  ref?: Ref<HTMLInputElement>;
};

/** Filters an existing list as the user types. */
export function ListSearchBar({
  id,
  label,
  placeholder,
  value,
  onValueChange,
  disabled,
  ref,
}: ListSearchBarProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);

  return (
    <InputGroup data-disabled={disabled || undefined}>
      <InputGroupAddon>
        <Icon name="search" />
      </InputGroupAddon>
      <InputGroupInput
        id={id}
        ref={input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        disabled={disabled}
        value={value}
        onChange={(event) => onValueChange(event.currentTarget.value)}
        className="[&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            aria-label="Clear search"
            size="icon-sm"
            disabled={disabled}
            onClick={() => {
              hapticFeedback("selection");
              input.current?.focus();
              onValueChange("");
            }}
          >
            <Icon name="close" />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
