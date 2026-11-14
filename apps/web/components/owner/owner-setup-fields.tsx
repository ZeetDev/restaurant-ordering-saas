"use client";

import { Input } from "@workspace/ui/components/m3e/input";
import { Textarea } from "@workspace/ui/components/m3e/textarea";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import type { ChangeEventHandler, ComponentProps, ReactNode } from "react";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

export function OwnerField({
  id,
  label,
  error,
  hint,
  multiline,
  ...props
}: Omit<ComponentProps<typeof Input>, "id" | "onChange"> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  multiline?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
}) {
  const common = {
    id,
    value: props.value,
    maxLength: props.maxLength,
    required: props.required,
    name: props.name,
    autoComplete: props.autoComplete,
    disabled: props.disabled,
    "aria-invalid": !!error,
    "aria-describedby": fieldDescription(id, error, !!hint),
  };
  return (
    <AuthField id={id} label={label} error={error} hint={hint}>
      {multiline ? (
        <Textarea {...common} rows={3} onChange={props.onChange} />
      ) : (
        <Input {...props} {...common} />
      )}
    </AuthField>
  );
}

export function SetupValue({ value }: { value: number }) {
  return (
    <span className="relative inline-flex tabular-nums">
      <span aria-hidden="true">
        <SlidingNumber value={value} />
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
