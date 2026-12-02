"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { authSnackbar } from "./auth-snackbar";

export function AuthLinkTools({ path, label = "Setup link" }: { path: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const inputId = `${id}-link`;
  const helpId = `${id}-help`;
  return (
    <div className="grid min-w-0 gap-3">
      <Typography as="label" variant="S3" htmlFor={inputId}>
        {label}
      </Typography>
      <Input
        ref={input}
        id={inputId}
        leftIcon={<Icon name="link" />}
        placeholder="https://example.com/accept-invite"
        readOnly
        value={fallback || path}
        aria-describedby={helpId}
        onClick={(event) => event.currentTarget.select()}
      ></Input>
      <Typography variant="Caption" tone="muted" id={helpId}>
        Use the latest link.
      </Typography>
      <div className="flex flex-wrap gap-3">
        <Button
          size="md"
          type="button"
          onClick={async () => {
            if (busy) return;
            hapticFeedback("tap");
            const url = new URL(path, window.location.origin).href;
            setBusy(true);
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              hapticFeedback("success");
              authSnackbar("Link copied.", "success");
              setFallback("");
            } catch {
              setFallback(url);
              setCopied(false);
              hapticFeedback("error");
              authSnackbar("Copy the selected link manually.", "warning");
              requestAnimationFrame(() => {
                input.current?.focus();
                input.current?.select();
              });
            } finally {
              setBusy(false);
            }
          }}
          variant={"outline"}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? "Copying" : <>{copied ? "Link copied" : "Copy link"}</>}
        </Button>
        <Button size="md" nativeButton={false} render={<Link href={path} />} variant={"secondary"}>
          Open link
        </Button>
      </div>
    </div>
  );
}
