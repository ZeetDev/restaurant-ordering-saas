"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { useCustomerIdentity } from "./customer-activity";

export function CustomerBackBar({
  pageTitle,
  serviceHref,
  share,
  destinationLabel,
  fallbackHref,
  context,
}: {
  pageTitle: string;
  serviceHref?: string;
  share?: { title: string; href: string };
  destinationLabel: string;
  fallbackHref: string;
  context?: ReactNode;
}) {
  const { tableLabel } = useCustomerIdentity();
  const [shareMessage, setShareMessage] = useState("");
  const [isSharing, setIsSharing] = useState(false);

  async function sharePage() {
    if (!share || isSharing) return;
    setIsSharing(true);
    setShareMessage("");
    try {
      const url = new URL(share.href, window.location.origin).href;
      if (navigator.share) {
        await navigator.share({ title: share.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareMessage("Link copied.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setShareMessage("Couldn’t share the link. You can copy it from the address bar.");
      }
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <div className="px-4 py-2.5 min-[375px]:px-5 sm:px-6" data-slot="customer-back-bar">
      <div className="flex items-center gap-2 sm:gap-3">
        <Button
          aria-label={`Go to ${destinationLabel}`}
          render={<Link href={fallbackHref} />}
          nativeButton={false}
          role="link"
          variant="ghost"
          size="icon-sm"
        >
          <Icon name="arrow_back" />
        </Button>
        <div className="min-w-0 flex-1">
          <Typography variant="S2" className="wrap-anywhere">
            {pageTitle}
          </Typography>
          <Typography variant="Caption" tone="muted" className="wrap-anywhere">
            {tableLabel}
          </Typography>
        </div>
        {context}
        {serviceHref ? (
          <Button
            aria-label="Request service"
            render={<Link href={serviceHref} />}
            nativeButton={false}
            role="link"
            variant="tonal"
            size="icon-sm"
          >
            <Icon name="notifications" />
          </Button>
        ) : null}
        {share ? (
          <Button
            aria-label="Share this dish"
            onClick={sharePage}
            disabled={isSharing}
            variant="tonal"
            size="icon-sm"
          >
            <Icon name="share" />
          </Button>
        ) : null}
      </div>
      {share ? (
        <Typography
          role="status"
          variant="Caption"
          tone="muted"
          className={shareMessage ? "mt-1" : "sr-only"}
        >
          {shareMessage}
        </Typography>
      ) : null}
    </div>
  );
}
