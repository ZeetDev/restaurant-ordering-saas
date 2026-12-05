"use client";

import { type ReactNode } from "react";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/m3e/sidebar";

import { localDemoMode } from "@/lib/deployment-mode";
import { canOpenRolePanel, canSwitchRolePanels } from "@/lib/service-workspace";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { rolePanels } from "@/data/static/role-panels";

import { useDedicatedActor } from "./dedicated-workspace-boundary";

/** Switch only between the signed-in person's assigned panels. */
export function RolePanelLinks({
  memberId,
  restaurantName,
  current,
  onNavigate,
  children,
}: {
  memberId: string;
  restaurantName: string;
  current: (typeof rolePanels)[number]["permission"];
  onNavigate?: () => void;
  children: ReactNode;
}) {
  const actorId = useDedicatedActor();
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const member = state.staff.find((entry) => entry.id === (actorId ?? memberId));
  const currentPanel = rolePanels.find((panel) => panel.permission === current)!;
  if (!ready || !canSwitchRolePanels(member) || !member)
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            render={<Link href={currentPanel.href} />}
            onClick={onNavigate}
            aria-label={`${restaurantName}, ${currentPanel.label} workspace`}
          >
            {children}
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) hapticFeedback("selection");
      }}
    >
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" />}
            aria-label={`Switch panel, ${currentPanel.label} workspace, ${restaurantName}`}
          >
            {children}
          </DropdownMenuTrigger>
        </SidebarMenuItem>
      </SidebarMenu>
      <DropdownMenuContent side="bottom" align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Switch panel</DropdownMenuLabel>
          {rolePanels
            .filter((panel) => canOpenRolePanel(member, panel.permission))
            .map((panel) => (
              <DropdownMenuItem
                key={panel.permission}
                render={
                  <Link
                    href={
                      localDemoMode
                        ? panel.href
                        : `${panel.href}?staff=${encodeURIComponent(member.id)}`
                    }
                  />
                }
                aria-current={panel.permission === current ? "page" : undefined}
                onClick={onNavigate}
              >
                <Icon
                  name={
                    panel.permission === "manage"
                      ? "dashboard"
                      : panel.permission === "kitchen"
                        ? "chef_hat"
                        : panel.permission === "floor"
                          ? "room_service"
                          : "payments"
                  }
                  fill={panel.permission === current}
                />
                {panel.label}
                {panel.permission === current && <Icon name="check" className="ml-auto" />}
              </DropdownMenuItem>
            ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
