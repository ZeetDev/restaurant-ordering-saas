"use client";

import { useRef } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Slider } from "@workspace/ui/components/m3e/slider";
import { Typography } from "@workspace/ui/components/m3e/typography";

export type NumericFilterRange = readonly [minimum: number, maximum: number];

type NumericRangeFilterProps = {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: NumericFilterRange;
  onValueChange: (value: NumericFilterRange) => void;
  disabled?: boolean;
};

export function NumericRangeFilter({
  label,
  min,
  max,
  step = 1,
  value,
  onValueChange,
  disabled,
}: NumericRangeFilterProps) {
  const pointerTicked = useRef(false);

  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <Typography as="legend" variant="S3">
        {label}
      </Typography>
      <Slider
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={value}
        thumbCollisionBehavior="none"
        getAriaLabel={(index) => `${label} ${index === 0 ? "minimum" : "maximum"}`}
        onPointerDownCapture={() => {
          pointerTicked.current = false;
        }}
        onValueChange={(next, { reason }) => {
          if (typeof next === "number") return;
          const [minimum, maximum] = next;
          if (minimum === undefined || maximum === undefined) return;
          if (reason === "keyboard") {
            hapticFeedback("selection");
          } else if ((reason === "track-press" || reason === "drag") && !pointerTicked.current) {
            pointerTicked.current = true;
            hapticFeedback("selection");
          }
          onValueChange([minimum, maximum]);
        }}
      />
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1" aria-hidden="true">
        <Typography as="span" variant="B2" tone="muted">
          Min <SlidingNumber value={value[0]} />
        </Typography>
        <Typography as="span" variant="B2" tone="muted">
          Max <SlidingNumber value={value[1]} />
        </Typography>
      </div>
    </fieldset>
  );
}
