"use client";

import * as React from "react";

import { type VariantProps } from "class-variance-authority";

import { SlidingNumber } from "../../behavior/sliding-number";
import { cn } from "../../lib/m3e/cn";

import { inputVariants } from "./input";

function Textarea({
  className,
  variant,
  leftIcon,
  value,
  defaultValue,
  maxLength,
  onChange,
  form,
  "aria-describedby": describedBy,
  ...props
}: React.ComponentProps<"textarea"> &
  Pick<VariantProps<typeof inputVariants>, "variant"> & { leftIcon?: React.ReactNode }) {
  const hasLeftIcon = leftIcon != null && leftIcon !== false;
  const countId = React.useId();
  const container = React.useRef<HTMLDivElement>(null);
  const controlled = value != null;
  const [uncontrolledCount, setUncontrolledCount] = React.useState(() =>
    characterCount(defaultValue),
  );
  const count = controlled ? characterCount(value) : uncontrolledCount;
  const limit = maxLength != null && maxLength >= 0 ? maxLength : undefined;

  React.useEffect(() => {
    if (controlled) return;
    const field = container.current?.querySelector("textarea");
    const owner = field?.form;
    if (!field || !owner) return;
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setUncontrolledCount(field.value.length));
    };
    owner.addEventListener("reset", reset);
    return () => {
      owner.removeEventListener("reset", reset);
      cancelAnimationFrame(frame);
    };
  }, [controlled, form]);

  return (
    <div ref={container} data-slot="textarea-container" className="relative w-full min-w-0">
      <textarea
        data-slot="textarea"
        className={cn(
          inputVariants({ variant }),
          "flex field-sizing-content h-auto min-h-24 resize-none p-4",
          hasLeftIcon && "pl-12",
          className,
          "pb-9",
        )}
        value={value}
        defaultValue={defaultValue}
        maxLength={maxLength}
        form={form}
        aria-describedby={describedBy ? `${describedBy} ${countId}` : countId}
        onChange={(event) => {
          if (!controlled) setUncontrolledCount(event.currentTarget.value.length);
          onChange?.(event);
        }}
        {...props}
      />
      {hasLeftIcon && (
        <span
          data-slot="textarea-left-icon"
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-4 left-4 inline-flex size-6 items-center justify-center text-on-surface-variant *:size-full",
            props.disabled && "text-on-surface/38",
          )}
        >
          {leftIcon}
        </span>
      )}
      <span
        data-slot="textarea-counter"
        className="pointer-events-none absolute end-4 bottom-2 text-label-medium tabular-nums text-on-surface-variant"
      >
        <span id={countId} className="sr-only">
          {limit === undefined ? `${count} characters` : `${count} of ${limit} characters`}
        </span>
        <span aria-hidden="true" className="inline-flex items-center">
          <SlidingNumber value={count} />
          {limit === undefined ? " chars" : `/${limit}`}
        </span>
      </span>
    </div>
  );
}

function characterCount(value: React.ComponentProps<"textarea">["value"]) {
  return String(value ?? "").replace(/\r\n?/g, "\n").length;
}

export { Textarea };
