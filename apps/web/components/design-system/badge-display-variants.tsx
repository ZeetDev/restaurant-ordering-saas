"use client";

import { useState } from "react";

import { Badge } from "@workspace/ui/components/badge";

export function BadgeDisplayVariants() {
  const [showGuides, setShowGuides] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant="secondary">New</Badge>
      <Badge variant="success" dot>
        Online
      </Badge>
      {showGuides ? (
        <Badge variant="info" onRemove={() => setShowGuides(false)} removeLabel="Remove Guides">
          Guides
        </Badge>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuides(true)}
          className="text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Restore Guides
        </button>
      )}
    </div>
  );
}
