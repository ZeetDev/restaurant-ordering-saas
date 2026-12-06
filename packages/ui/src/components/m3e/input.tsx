"use client";

import * as React from "react";

import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/m3e/cn";
import { controlHeights, controlValues } from "../../lib/m3e/control-sizes";
import { parsePriceInput } from "../../lib/price-input";

import { Icon } from "./icon";

/*
 * M3 text field container.
 *  outlined: 1dp outline, 2dp primary outline on focus, extra-small corners
 *  filled:   surface-container-highest with an active-indicator underline
 * The 2dp focus stroke is an inset shadow, so nothing shifts on focus.
 */
const outlinedInput =
  "rounded-control-field border-(length:--border-width-control) border-control-outline bg-transparent hover:border-control-outline-hover focus-visible:border-control-outline-focus focus-visible:shadow-[inset_0_0_0_1px_var(--md-sys-color-primary)] disabled:border-control-outline-disabled aria-invalid:border-control-outline-error aria-invalid:focus-visible:shadow-[inset_0_0_0_1px_var(--md-sys-color-error)]";

const inputVariants = cva(
  "w-full min-w-0 text-control-value text-on-surface caret-primary transition-shape outline-none file:inline-flex file:h-8 file:border-0 file:bg-transparent file:text-control-label file:text-on-surface placeholder:text-on-surface-variant disabled:pointer-events-none disabled:cursor-not-allowed disabled:text-control-text-disabled",
  {
    variants: {
      variant: {
        outlined: outlinedInput,
        price: outlinedInput,
        filled:
          "rounded-t-control-field border-0 border-b border-on-surface-variant bg-surface-container-highest hover:bg-[color-mix(in_srgb,var(--md-sys-color-on-surface)_8%,var(--md-sys-color-surface-container-highest))] focus-visible:border-control-outline-focus focus-visible:shadow-[inset_0_-1px_0_0_var(--md-sys-color-primary)] disabled:border-control-text-disabled disabled:bg-on-surface/4 aria-invalid:border-control-outline-error",
      },
      size: {
        xs: `${controlHeights.xs} ${controlValues.xs}`,
        sm: `${controlHeights.sm} ${controlValues.sm}`,
        md: `${controlHeights.md} ${controlValues.md}`,
        lg: `${controlHeights.lg} ${controlValues.lg}`,
        default: `${controlHeights.default} ${controlValues.default}`,
      },
      hasLeftIcon: { true: "", false: "" },
      hasRightIcon: { true: "", false: "" },
    },
    compoundVariants: [
      {
        size: ["default", "md", "lg"],
        hasLeftIcon: true,
        className: "pl-control-padding-with-icon-standard",
      },
      {
        size: ["default", "md", "lg"],
        hasRightIcon: true,
        className: "pr-control-padding-with-icon-standard",
      },
      { size: ["xs", "sm"], hasLeftIcon: true, className: "pl-control-padding-with-icon-compact" },
      { size: ["xs", "sm"], hasRightIcon: true, className: "pr-control-padding-with-icon-compact" },
    ],
    defaultVariants: {
      variant: "outlined",
      size: "default",
      hasLeftIcon: false,
      hasRightIcon: false,
    },
  },
);

type InputProps = Omit<React.ComponentProps<"input">, "size"> &
  Omit<VariantProps<typeof inputVariants>, "hasLeftIcon" | "hasRightIcon"> & {
    /** Decorative icon before the text. Use InputGroup for interactive actions. */
    leftIcon?: React.ReactNode;
    /** Decorative icon after the text. Use InputGroup for interactive actions. */
    rightIcon?: React.ReactNode;
    /** Number-entry locale for the price variant. Defaults to en-US. */
    priceLocale?: string;
    /** Keep committed text ungrouped for forms that store decimal strings. */
    priceDisplay?: "localized" | "decimal";
    /** Receives the decimal amount and localized display text on price commit. */
    onPriceCommit?: (price: { amount: string; formatted: string }) => void;
  };

function Input({ variant, priceLocale, priceDisplay, onPriceCommit, ...props }: InputProps) {
  if (variant === "price") {
    return (
      <PriceInput
        {...props}
        priceLocale={priceLocale}
        priceDisplay={priceDisplay}
        onPriceCommit={onPriceCommit}
      />
    );
  }
  return <StyledInput {...props} variant={variant} />;
}

function PriceInput({
  priceLocale = "en-US",
  priceDisplay = "localized",
  onPriceCommit,
  value,
  defaultValue,
  onChange,
  onBlur,
  onKeyDown,
  leftIcon = <Icon name="payments" />,
  placeholder = "1k",
  inputMode = "text",
  ...props
}: InputProps) {
  const [draft, setDraft] = React.useState(defaultValue ?? "");

  function commitPrice(input: HTMLInputElement, onNormalize?: () => void) {
    if (input.readOnly || input.disabled) return;
    const result = parsePriceInput(input.value, priceLocale);
    if (!result) return;
    const display = priceDisplay === "decimal" ? result.amount : result.formatted;
    if (display !== input.value) onNormalize?.();
    setDraft(display);
    onPriceCommit?.(result);
  }

  return (
    <StyledInput
      {...props}
      variant="price"
      type="text"
      inputMode={inputMode}
      placeholder={placeholder}
      leftIcon={leftIcon}
      value={value ?? draft}
      onChange={(event) => {
        setDraft(event.currentTarget.value);
        onChange?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing)
          return;
        if (event.repeat) {
          event.preventDefault();
          return;
        }
        // A changed amount consumes Enter. A subsequent Enter can submit the form.
        commitPrice(event.currentTarget, () => event.preventDefault());
      }}
      onBlur={(event) => {
        commitPrice(event.currentTarget);
        onBlur?.(event);
      }}
    />
  );
}

function StyledInput({
  className,
  type,
  variant,
  size,
  leftIcon,
  rightIcon,
  ...props
}: InputProps) {
  const hasLeftIcon = leftIcon != null && leftIcon !== false;
  const hasRightIcon = rightIcon != null && rightIcon !== false;
  const input = (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(inputVariants({ variant, size, hasLeftIcon, hasRightIcon }), className)}
      {...props}
    />
  );
  // Existing consumers, including InputGroup and forwarded refs, keep a bare input.
  if (!hasLeftIcon && !hasRightIcon) return input;
  const small = size === "xs" || size === "sm";
  const iconClassName = cn(
    "pointer-events-none absolute top-1/2 inline-flex -translate-y-1/2 items-center justify-center text-on-surface-variant *:size-full",
    props.disabled && "text-control-text-disabled",
    small ? "size-control-icon-compact" : "size-control-icon-standard",
  );
  return (
    <div data-slot="input-with-icons" className="relative w-full min-w-0">
      {input}
      {hasLeftIcon && (
        <span
          data-slot="input-left-icon"
          aria-hidden="true"
          className={cn(
            iconClassName,
            small ? "left-control-padding-inline-compact" : "left-control-padding-inline-standard",
          )}
        >
          {leftIcon}
        </span>
      )}
      {hasRightIcon && (
        <span
          data-slot="input-right-icon"
          aria-hidden="true"
          className={cn(
            iconClassName,
            small
              ? "right-control-padding-inline-compact"
              : "right-control-padding-inline-standard",
          )}
        >
          {rightIcon}
        </span>
      )}
    </div>
  );
}

export { Input, type InputProps, inputVariants };
