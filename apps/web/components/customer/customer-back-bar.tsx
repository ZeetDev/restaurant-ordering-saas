"use client";

import { useRouter } from "next/navigation";

import { Button } from "@workspace/ui/components/button";
import { ArrowLeft } from "lucide-react";

type CustomerBackBarProps = {
  destinationLabel: string;
  fallbackHref: string;
  returnToPrevious?: boolean;
};

/** Shared back-only header for focused customer ordering screens. */
export function CustomerBackBar({
  destinationLabel,
  fallbackHref,
  returnToPrevious = false,
}: CustomerBackBarProps) {
  const router = useRouter();
  const label = `Go to ${destinationLabel}`;

  function goBack() {
    if (returnToPrevious) router.back();
    else router.push(fallbackHref);
  }

  return (
    <div data-slot="customer-back-bar" className="p-5 sm:p-6">
      <Button
        aria-label={label}
        onClick={goBack}
        size="sm"
        title={label}
        type="button"
        variant="outline"
      >
        <ArrowLeft aria-hidden="true" />
        {label}
      </Button>
    </div>
  );
}
