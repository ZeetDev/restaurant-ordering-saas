"use client";

import Link from "next/link";

import { IconArrowUpRight } from "@tabler/icons-react";

import { serviceAccess } from "@/lib/service-workspace";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { rolePanels } from "@/data/static/role-panels";

import { useDedicatedActor } from "./dedicated-workspace-boundary";

/** Show only other panels this same sample person is allowed to open. */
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
  const access = serviceAccess(member);
  const panels = rolePanels.filter(
    (panel) => panel.permission !== current && access[panel.permission],
  );
  if (!ready || !member || !panels.length) return null;
  return (
    <nav aria-label="Other role panels" className="border-t border-sidebar-border pt-4">
      <p className="px-3 pb-2 text-caption text-sidebar-foreground/80">Role panels</p>
      {panels.map((panel) => (
        <Link
          key={panel.permission}
          href={`${panel.href}?staff=${encodeURIComponent(member.id)}`}
          onClick={onNavigate}
          className="flex min-h-11 items-center justify-between gap-3 rounded-control p-3 text-label text-sidebar-foreground outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          {panel.label}
          <IconArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ))}
    </nav>
  );
}
