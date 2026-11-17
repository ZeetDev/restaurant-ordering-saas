"use client";

import { useEffect, useRef } from "react";

import { Notice } from "@workspace/ui/components/notice";

/** Announces every invalid submission, including Enter from the same field.
 * Focus runs after React has committed the field's error description. */
export function FormValidationSummary({
  errors,
  prefix,
  submission,
}: {
  errors: Readonly<Record<string, string | undefined>>;
  prefix: string;
  submission: number;
}) {
  const handledSubmission = useRef(0);
  const issues = Object.entries(errors).flatMap(([field, message]) =>
    message ? [{ id: `${prefix}-${field}`, message }] : [],
  );
  const first = issues[0]?.id;
  useEffect(() => {
    if (handledSubmission.current === submission) return;
    handledSubmission.current = submission;
    if (first) document.getElementById(first)?.focus();
  }, [first, submission]);
  if (!issues.length) return null;
  return (
    <Notice
      key={submission}
      role="alert"
      aria-atomic="true"
      tone="error"
      title="Check the highlighted fields"
    >
      <ul>
        {issues.map((issue) => (
          <li key={issue.id}>
            <a
              href={`#${issue.id}`}
              className="flex min-h-11 items-center rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
    </Notice>
  );
}
