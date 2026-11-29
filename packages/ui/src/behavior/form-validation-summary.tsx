"use client";

import { useEffect, useRef } from "react";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";

/** Announces every invalid submission, including Enter from the same field.
 * Focus runs after React has committed the field's error description. */
export function FormValidationSummary({
  errors,
  prefix,
  submission,
  onInvalid,
}: {
  errors: Readonly<Record<string, string | undefined>>;
  prefix: string;
  submission: number;
  /** Provide another feedback presentation while retaining committed-field focus. */
  onInvalid?: (message: string, firstFieldId: string) => void;
}) {
  const handledSubmission = useRef(0);
  const issues = Object.entries(errors).flatMap(([field, message]) =>
    message ? [{ id: `${prefix}-${field}`, message }] : [],
  );
  const first = issues[0]?.id;
  const message = issues.map((issue) => issue.message).join(" ");
  useEffect(() => {
    if (handledSubmission.current === submission) return;
    handledSubmission.current = submission;
    if (first) {
      onInvalid?.(message, first);
      document.getElementById(first)?.focus();
    }
  }, [first, message, onInvalid, submission]);
  if (onInvalid || !issues.length) return null;
  return (
    <NativeM3Alert key={submission} aria-atomic="true" variant={"destructive"} role={"alert"}>
      <NativeM3AlertTitle>{"Check the highlighted fields"}</NativeM3AlertTitle>
      <NativeM3AlertDescription>
        <ul>
          {issues.map((issue) => (
            <li key={issue.id}>
              <a
                href={`#${issue.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(issue.id)?.focus();
                }}
              >
                {issue.message}
              </a>
            </li>
          ))}
        </ul>
      </NativeM3AlertDescription>
    </NativeM3Alert>
  );
}
