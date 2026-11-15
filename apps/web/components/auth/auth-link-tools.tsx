"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";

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
      <label className="text-label-large font-semibold" htmlFor={inputId}>
        {label}
      </label>
      <Input
        ref={input}
        id={inputId}
        readOnly
        value={fallback || path}
        aria-describedby={helpId}
        onClick={(event) => event.currentTarget.select()}
      ></Input>
      <p id={helpId} className="text-body-small text-muted-foreground">
        Demo link for this browser only. It grants no live access.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          onClick={async () => {
            const url = new URL(path, window.location.origin).href;
            setBusy(true);
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setFallback("");
            } catch {
              setFallback(url);
              setCopied(false);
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
          {busy ? (
            "Copying"
          ) : (
            <>
              {copied ? (
                <Icon name="check" aria-hidden="true" />
              ) : (
                <Icon name="content_copy" aria-hidden="true" />
              )}
              {copied ? "Link copied" : "Copy link"}
            </>
          )}
        </Button>
        <Button nativeButton={false} render={<Link href={path} />} variant={"secondary"}>
          <Icon name="open_in_new" aria-hidden="true" />
          Open staff preview
        </Button>
      </div>
      <p role="status" className="text-body-small text-muted-foreground">
        {fallback
          ? "Clipboard unavailable. The full link is selected above; copy it manually."
          : copied
            ? "Demo link copied to clipboard."
            : "No email or SMS is sent."}
      </p>
    </div>
  );
}
