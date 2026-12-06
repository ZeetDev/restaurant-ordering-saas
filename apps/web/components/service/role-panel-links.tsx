"use client";

import Link from "next/link";

import { NavigationRail, NavigationRailItem } from "@workspace/ui/components/m3e/navigation";
import { useSidebar } from "@workspace/ui/components/m3e/sidebar";

import { localDemoMode } from "@/lib/deployment-mode";
import { canOpenRolePanel, canSwitchRolePanels } from "@/lib/service-workspace";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { rolePanels } from "@/data/static/role-panels";

import { useDedicatedActor } from "./dedicated-workspace-boundary";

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
  const { state: sidebarState, isMobile } = useSidebar();
  const collapsed = sidebarState === "collapsed" && !isMobile;
  const member = state.staff.find((entry) => entry.id === (actorId ?? memberId));
  if (!ready || !member || !canSwitchRolePanels(member)) return null;
  return (
    <NavigationRail embedded expanded={!collapsed} narrow aria-label="Panels">
      {rolePanels
        .filter((panel) => canOpenRolePanel(member, panel.permission))
        .map((panel) => (
          <NavigationRailItem
            key={panel.permission}
            icon={
              panel.permission === "manage"
                ? "dashboard"
                : panel.permission === "kitchen"
                  ? "chef_hat"
                  : panel.permission === "floor"
                    ? "room_service"
                    : "payments"
            }
            label={collapsed ? undefined : panel.label}
            aria-label={panel.label}
            active={panel.permission === current}
            render={
              <Link
                href={
                  localDemoMode
                    ? panel.href
                    : `${panel.href}?staff=${encodeURIComponent(member.id)}`
                }
              />
            }
            onClick={onNavigate}
          />
        ))}
    </NavigationRail>
  );
}
