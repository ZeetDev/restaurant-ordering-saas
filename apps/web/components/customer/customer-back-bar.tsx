"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@workspace/ui/components/button";
import { ChevronLeft, Search, Share2 } from "lucide-react";

type CustomerBackBarProps = {
  pageTitle: string;
  searchHref: string;
  destinationLabel: string;
  fallbackHref: string;
  returnToPrevious?: boolean;
};

/** Shared page header for focused customer ordering screens. */
export function CustomerBackBar({
  pageTitle,
  searchHref,
  destinationLabel,
  fallbackHref,
  returnToPrevious = false,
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
    if (isSharing) return;
    setIsSharing(true);
    setShareMessage("");
    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({ title: document.title || pageTitle, url });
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
      <div className="flex items-center gap-3">
        <Button
          aria-label={label}
          onClick={goBack}
          size="icon-sm"
          title={label}
          type="button"
          variant="outline"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </Button>
        <p className="min-w-0 flex-1 text-heading font-semibold wrap-break-word">{pageTitle}</p>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            aria-label="Search the menu"
            title="Search the menu"
            size="icon-sm"
            variant="outline"
            type="button"
            onClick={() => router.push(searchHref)}
          >
            <Search aria-hidden="true" className="size-5" />
          </Button>
          <Button
            aria-label="Share this page"
            title="Share this page"
            size="icon-sm"
            variant="outline"
            type="button"
            disabled={isSharing}
            onClick={sharePage}
          >
            <Share2 aria-hidden="true" className="size-5" />
          </Button>
        </div>
      </div>
      <p
        role="status"
        className={shareMessage ? "mt-2 text-caption text-muted-foreground" : "sr-only"}
      >
        {shareMessage}
      </p>
    </div>
  );
}
