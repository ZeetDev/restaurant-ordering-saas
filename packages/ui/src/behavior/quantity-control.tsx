"use client";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { ButtonGroup, ButtonGroupText } from "@workspace/ui/components/m3e/button-group";
import { Icon } from "@workspace/ui/components/m3e/icon";

export function QuantityControl({
  value,
  onValueChange,
  label,
  min = 0,
  max = Infinity,
  disabled = false,
}: {
  value: number;
  onValueChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <ButtonGroup aria-label={`${label} quantity`}>
      <Button
        type="button"
        variant="tonal"
        size="icon"
        aria-label={`Remove one ${label}`}
        disabled={disabled || value <= min}
        onClick={() => onValueChange(Math.max(min, value - 1))}
      >
        <Icon name="remove"></Icon>
      </Button>
      <ButtonGroupText>
        <output aria-label={`${label} quantity`}>
          <span className="sr-only">{value}</span>
          <span aria-hidden="true">
            <SlidingNumber value={value} />
          </span>
        </output>
      </ButtonGroupText>
      <Button
        type="button"
        size="icon"
        aria-label={`Add one ${label}`}
        disabled={disabled || value >= max}
        onClick={() => onValueChange(Math.min(max, value + 1))}
      >
        <Icon name="add"></Icon>
      </Button>
    </ButtonGroup>
  );
}
