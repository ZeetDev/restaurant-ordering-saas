"use client";

import { type ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

type CustomerBackBarProps = {
  pageTitle: string;
  searchHref?: string;
  serviceHref?: string;
  share?: { title: string; href: string };
  destinationLabel: string;
  fallbackHref: string;
  returnToPrevious?: boolean;
  context?: ReactNode;
  disabled?: boolean;
};

/** Shared page header for focused customer ordering screens. */
export function CustomerBackBar({
  pageTitle,
  searchHref,
  serviceHref,
  share,
  destinationLabel,
  fallbackHref,
  returnToPrevious = false,
  context,
  disabled = false,
}: CustomerBackBarProps) {
  const router = useRouter();
  const [hasScrolled, setHasScrolled] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [isSharing, setIsSharing] = useState(false);
  const label = `Go to ${destinationLabel}`;

  useEffect(() => {
    const updateScrolledState = () => setHasScrolled(window.scrollY > 0);
    updateScrolledState();
    window.addEventListener("scroll", updateScrolledState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrolledState);
  }, []);

  function goBack() {
    if (returnToPrevious) router.back();
    else router.push(fallbackHref);
  }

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
        setShareMessage("Unable to share. Copy the link from your address bar.");
      }
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <div
      data-slot="customer-back-bar"
      className={`border-b p-5 sm:p-6 ${hasScrolled ? "border-border" : "border-transparent"}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Button
          aria-label={label}
          disabled={disabled}
          onClick={goBack}
          title={label}
          type="button"
          variant={"outline"}
          size={"icon"}
        >
          <Icon name="chevron_left" aria-hidden="true" className="size-5" />
        </Button>
        <p className="min-w-[7ch] flex-1 text-title-large font-semibold wrap-break-word">
          {pageTitle}
        </p>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {context}
          {searchHref ? (
            <Button
              aria-label="Search the menu"
              title="Search the menu"
              render={<Link href={searchHref} />}
              nativeButton={false}
              variant={"outline"}
              size={"icon"}
            >
              <Icon name="search" aria-hidden="true" className="size-5" />
            </Button>
          ) : null}
          {serviceHref ? (
            <Button
              aria-label="Request service"
              title="Request service"
              render={<Link href={serviceHref} />}
              nativeButton={false}
              variant={"outline"}
              size={"icon"}
            >
              <Icon name="notifications" aria-hidden="true" className="size-5" />
            </Button>
          ) : null}
          {share ? (
            <Button
              aria-label="Share this dish"
              title="Share this dish"
              type="button"
              disabled={isSharing}
              onClick={sharePage}
              variant={"outline"}
              size={"icon"}
            >
              <Icon name="share" aria-hidden="true" className="size-5" />
            </Button>
          ) : null}
        </div>
      </div>
      {share ? (
        <p
          role="status"
          className={shareMessage ? "mt-2 text-body-small text-muted-foreground" : "sr-only"}
        >
          {shareMessage}
        </p>
      ) : null}
    </div>
  );
}
