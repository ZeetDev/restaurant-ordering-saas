"use client";

import { type ReactNode } from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/m3e/field";

import { AuthNotice } from "./auth-snackbar";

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
      {hint && !error && <FieldDescription id={`${id}-help`}>{hint}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}

export function fieldDescription(id: string, error?: string, hasHint = false) {
  return error ? `${id}-error` : hasHint ? `${id}-help` : undefined;
}

export function AuthActionError({ message, revision }: { message: string; revision?: number }) {
  return <AuthNotice message={message} revision={revision} />;
}
