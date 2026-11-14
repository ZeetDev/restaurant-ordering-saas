"use client";

import { type ComponentProps, type ReactNode, useId } from "react";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Field, FieldDescription, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Textarea } from "@workspace/ui/components/m3e/textarea";

export function TextareaField({
  id,
  label,
  description,
  optional = false,
  value,
  maxLength,
  "aria-describedby": describedBy,
  ...props
}: Omit<ComponentProps<typeof Textarea>, "value" | "defaultValue" | "className" | "style"> & {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  optional?: boolean;
}) {
  const generatedId = useId(),
    fieldId = id ?? generatedId,
    helperId = `${fieldId}-help`,
    countId = `${fieldId}-count`;
  const ids = [
    describedBy,
    description ? helperId : undefined,
    maxLength !== undefined ? countId : undefined,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <Field>
      <FieldLabel htmlFor={fieldId}>
        {label}
        {optional ? " (optional)" : null}
      </FieldLabel>
      <Textarea
        {...props}
        id={fieldId}
        value={value}
        maxLength={maxLength}
        aria-describedby={ids || undefined}
      ></Textarea>
      {description ? <FieldDescription id={helperId}>{description}</FieldDescription> : null}
      {maxLength !== undefined ? (
        <FieldDescription id={countId}>
          <span className="sr-only">
            {value.length} of {maxLength} characters
          </span>
          <span aria-hidden="true">
            <SlidingNumber value={value.length} />/{maxLength}
          </span>
        </FieldDescription>
      ) : null}
    </Field>
  );
}
