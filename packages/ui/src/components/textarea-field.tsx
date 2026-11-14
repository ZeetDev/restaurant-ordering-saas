"use client";

import { type ComponentProps, type ReactNode, useId } from "react";

import { Textarea } from "@workspace/ui/components/m3e/textarea";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { cn } from "@workspace/ui/lib/m3e/cn";

type TextareaFieldProps = Omit<ComponentProps<typeof Textarea>, "value" | "defaultValue"> & {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  optional?: boolean;
  containerClassName?: string;
};

/** Labeled multiline field with accessible helper text and a character counter. */
function TextareaField({
  id,
  label,
  description,
  optional = false,
  containerClassName,
  className,
  value,
  maxLength,
  "aria-describedby": describedBy,
  ...props
}: TextareaFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helperId = `${fieldId}-help`;
  const countId = `${fieldId}-count`;
  const optionalId = `${fieldId}-optional`;
  const descriptionIds = [
    describedBy,
    optional ? optionalId : undefined,
    description ? helperId : undefined,
    maxLength !== undefined ? countId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("min-w-0", containerClassName)}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={fieldId} className="text-label font-semibold">
          {label}
        </label>
        {optional ? (
          <span id={optionalId} className="text-caption text-muted-foreground">
            Optional
          </span>
        ) : null}
      </div>
      <Textarea
        {...props}
        id={fieldId}
        value={value}
        maxLength={maxLength}
        aria-describedby={descriptionIds || undefined}
        className={cn(
          "text-base/6 shadow-none placeholder:text-muted-foreground focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
          className,
        )}
      />
      {description || maxLength !== undefined ? (
        <div className="mt-2 flex items-start justify-between gap-4 text-caption text-muted-foreground">
          {description ? <p id={helperId}>{description}</p> : null}
          {maxLength !== undefined ? (
            <span id={countId} className="ml-auto shrink-0 tabular-nums">
              <span className="sr-only">
                {value.length} of {maxLength} characters
              </span>
              <span aria-hidden="true" className="inline-flex items-center">
                <SlidingNumber value={value.length} />/{maxLength}
              </span>
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export { TextareaField, type TextareaFieldProps };
