"use client";

import Link from "next/link";

import { Icon } from "@workspace/ui/components/m3e/icon";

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
  const panels = rolePanels.filter((panel) => panel.permission !== current);
  return (
    <nav aria-label="Owner panel switcher" className="border-t border-sidebar-border pt-4">
      <p className="px-3 pb-2 text-body-small text-sidebar-foreground/80">Switch panel · Owner</p>
      <p className="px-3 pb-3 text-body-small wrap-anywhere text-sidebar-foreground/80">
        {member.name}
      </p>
      {panels.map((panel) => (
        <Link
          key={panel.permission}
          href={`${panel.href}?staff=${encodeURIComponent(member.id)}`}
          onClick={onNavigate}
          className="flex min-h-11 items-center justify-between gap-3 rounded-full p-3 text-label-large text-sidebar-foreground outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          {panel.label}
          <Icon name="north_east" aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ))}
    </nav>
  );
}
