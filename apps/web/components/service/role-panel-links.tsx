"use client";

import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { ButtonGroup } from "@workspace/ui/components/m3e/button-group";

import { canSwitchRolePanels } from "@/lib/service-workspace";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { rolePanels } from "@/data/static/role-panels";

import { useDedicatedActor } from "./dedicated-workspace-boundary";

/** Keep the Owner identity while switching between operational panels. */
export function RolePanelLinks({
  memberId,
  current,
  onNavigate,
}: {
  memberId: string;
  current: (typeof rolePanels)[number]["permission"];
  onNavigate?: () => void;
}) {
  const actorId = useDedicatedActor();
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const member = state.staff.find((entry) => entry.id === (actorId ?? memberId));
  if (!ready || !canSwitchRolePanels(member) || !member) return null;
  return (
    <nav aria-label="Switch panel" className="@container">
      <ButtonGroup className="grid w-full grid-cols-1 rounded-xl bg-surface-container @min-[11rem]:grid-cols-2 @min-[20rem]:grid-cols-[repeat(4,auto)]">
        {rolePanels.map((panel) => {
          const active = panel.permission === current;
          return (
            <Button
              key={panel.permission}
              nativeButton={false}
              variant={active ? "tonal" : "ghost"}
              aria-current={active ? "true" : undefined}
              render={
                <Link
                  href={`${panel.href}?staff=${encodeURIComponent(member.id)}`}
                  role="link"
                  onNavigate={() => {
                    if (!active) hapticFeedback("selection");
                    onNavigate?.();
                  }}
                />
              }
            >
              {panel.label}
            </Button>
          );
        })}
      </ButtonGroup>
    </nav>
  );
}
