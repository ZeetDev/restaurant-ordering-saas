"use client";

import { type ComponentProps } from "react";

import { useCountdown } from "@workspace/ui/behavior/countdown";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { Spinner } from "@workspace/ui/components/m3e/spinner";
import { Typography } from "@workspace/ui/components/m3e/typography";

export function AuthResendButton({
  retryAt = 0,
  pending = false,
  disabled,
  ...props
}: Omit<ComponentProps<typeof Button>, "children"> & { retryAt?: number; pending?: boolean }) {
  const remaining = useCountdown(retryAt);
  const waiting = remaining > 0;
  return (
    <div className="flex min-h-14 items-center justify-center">
      {pending ? (
        <Typography
          as="div"
          variant="B2"
          tone="muted"
          role="status"
          className="flex items-center gap-2"
        >
          <Spinner aria-hidden="true" />
          Sending link…
        </Typography>
      ) : waiting ? (
        <Typography as="div" variant="B2" tone="muted">
          <Typography
            as="span"
            variant="B2"
            aria-hidden="true"
            className="inline-flex items-center gap-2"
          >
            Resend link in
            <span className="inline-flex tabular-nums">
              <SlidingNumber value={Math.floor(remaining / 60)} />:
              <SlidingNumber value={remaining % 60} padStart />
            </span>
          </Typography>
          <span className="sr-only">You can resend the link in {remaining} seconds.</span>
        </Typography>
      ) : (
        <Button size="md" variant="text" disabled={disabled} {...props}>
          Resend link
        </Button>
      )}
      <span role="status" className="sr-only">
        {retryAt > 0 && !waiting && !pending ? "You can resend the link now." : ""}
      </span>
    </div>
  );
}
