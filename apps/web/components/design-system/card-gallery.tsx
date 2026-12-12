"use client";

import { useEffect, useRef } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { CardFoundationShowcase } from "./card-foundation-showcase";
import { GuestCardShowcase } from "./guest-card-showcase";
import { OwnerCardShowcase } from "./owner-card-showcase";
import { StaffCardShowcase } from "./staff-card-showcase";
import { StateCardShowcase } from "./state-card-showcase";

export function CardGallery({
  initialView,
}: {
  initialView: "foundations" | "guest" | "staff" | "owner" | "states";
}) {
  const tabScrollArea = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = tabScrollArea.current;
    const selected = area?.querySelector('[aria-selected="true"]');
    if (!area || !selected) return;
    const viewport = area.getBoundingClientRect();
    const tab = selected.getBoundingClientRect();
    if (tab.left < viewport.left) area.scrollLeft += tab.left - viewport.left;
    else if (tab.right > viewport.right) area.scrollLeft += tab.right - viewport.right;
  }, [initialView]);

  return (
    <Tabs
      defaultValue={initialView}
      className="min-w-0"
      onValueChange={(view) => {
        hapticFeedback("selection");
        const url = new URL(window.location.href);
        if (typeof view === "string" && view !== "foundations") url.searchParams.set("view", view);
        else url.searchParams.delete("view");
        url.hash = "";
        window.history.replaceState(null, "", url);
      }}
    >
      <div ref={tabScrollArea} className="min-w-0 overflow-x-auto scrollbar-thin">
        <TabsList aria-label="Card collections" variant="segmented" activateOnFocus={false}>
          <TabsTrigger value="foundations">Foundations</TabsTrigger>
          <TabsTrigger value="guest">Guest ordering</TabsTrigger>
          <TabsTrigger value="staff">Staff operations</TabsTrigger>
          <TabsTrigger value="owner">Owner &amp; admin</TabsTrigger>
          <TabsTrigger value="states">States</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="foundations" className="min-w-0">
        <CardFoundationShowcase />
      </TabsContent>
      <TabsContent value="guest" className="min-w-0">
        <GuestCardShowcase />
      </TabsContent>
      <TabsContent value="staff" className="min-w-0">
        <StaffCardShowcase />
      </TabsContent>
      <TabsContent value="owner" className="min-w-0">
        <OwnerCardShowcase />
      </TabsContent>
      <TabsContent value="states" className="min-w-0">
        <StateCardShowcase />
      </TabsContent>
    </Tabs>
  );
}
