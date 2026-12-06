"use client";

import * as React from "react";

import { type VariantProps } from "class-variance-authority";

import { SlidingNumber } from "../../behavior/sliding-number";
import { cn } from "../../lib/m3e/cn";

import { inputVariants } from "./input";

function Textarea({
  className,
  variant,
  rows = 1,
  leftIcon,
  fillHeight = false,
  value,
  defaultValue,
  maxLength,
  onChange,
  form,
  "aria-describedby": describedBy,
  ...props
}: React.ComponentProps<"textarea"> &
  Pick<VariantProps<typeof inputVariants>, "variant"> & {
    leftIcon?: React.ReactNode;
    /** Fill the remaining space in a column and scroll long content inside the field. */
    fillHeight?: boolean;
  }) {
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
    <div
      ref={container}
      data-slot="textarea-container"
      className={cn(
        "relative w-full min-w-0",
        fillHeight && "flex min-h-control-lg flex-1 flex-col",
      )}
    >
      <textarea
        data-slot="textarea"
        className={cn(
          inputVariants({ variant }),
          "flex h-auto resize-y overflow-y-auto px-control-padding-inline-standard py-control-padding-block-standard",
          fillHeight
            ? "field-sizing-fixed min-h-0 flex-1 overflow-x-hidden overflow-y-auto wrap-anywhere"
            : "field-sizing-content h-auto",
          hasLeftIcon && "pl-control-padding-with-icon-standard",
          className,
        )}
        rows={rows}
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
            "pointer-events-none absolute top-control-padding-block-standard left-control-padding-inline-standard inline-flex size-control-icon-standard items-center justify-center text-on-surface-variant *:size-full",
            props.disabled && "text-control-text-disabled",
          )}
        >
          {leftIcon}
        </span>
      )}
      <span
        data-slot="textarea-counter"
        className="pointer-events-none mt-1 block px-control-padding-inline-standard text-right text-label-medium text-on-surface-variant tabular-nums"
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
