"use client";

import { type ReactNode, useEffect, useRef } from "react";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";

export function AuthField({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {hint && <FieldDescription id={`${id}-help`}>{hint}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}

export function fieldDescription(id: string, error?: string, hasHint = false) {
  return [hasHint && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

export function AuthActionError({ message }: { message: string }) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message) target.current?.focus();
  }, [message]);
  if (!message) return null;
  return (
    <NativeM3Alert ref={target} tabIndex={-1} variant={"destructive"} role={"alert"}>
      {<Icon name="error" className="size-5" />}
      <NativeM3AlertDescription>{message}</NativeM3AlertDescription>
    </NativeM3Alert>
  );
}
