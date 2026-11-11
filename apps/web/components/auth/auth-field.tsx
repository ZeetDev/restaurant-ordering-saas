"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { IconAlertCircle } from "@tabler/icons-react";
import { Notice } from "@workspace/ui/components/notice";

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
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="text-label font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <div id={`${id}-help`} className="text-caption text-muted-foreground">
          {hint}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} className="text-caption text-restaurant-error-ink">
          {error}
        </p>
      )}
    </div>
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
    <Notice
      ref={target}
      tabIndex={-1}
      role="alert"
      tone="error"
      icon={<IconAlertCircle className="size-5" />}
      className="mb-5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {message}
    </Notice>
  );
}
