"use client";

import { type ReactNode } from "react";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { NavigationRail, NavigationRailItem } from "@workspace/ui/components/m3e/navigation";
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@workspace/ui/components/m3e/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { localDemoMode } from "@/lib/deployment-mode";
import { canSwitchRolePanels } from "@/lib/service-workspace";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { LocalSignOut } from "@/components/auth/local-sign-out";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";
import { DedicatedWorkspaceLink } from "@/components/service/dedicated-workspace-link";
import { RolePanelLinks } from "@/components/service/role-panel-links";

import { adminStaffRoles } from "@/data/static/admin-staff";
import { rolePanels } from "@/data/static/role-panels";

export type StaffSidebarItem = {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  activity?: ReactNode;
  compactActivity?: ReactNode;
  count?: number;
  countLabel?: string;
};

export function StaffSidebar({
  panel,
  memberId,
  context,
  items,
  utilities = [],
  onLock,
}: {
  panel: (typeof rolePanels)[number]["permission"];
  memberId: string;
  context: string;
  items: StaffSidebarItem[];
  utilities?: StaffSidebarItem[];
  onLock?: () => void;
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const actorId = useDedicatedActor();
  const workspace = useRestaurantPreview();
  const profile = workspace.adminSetupDrafts.profile.value;
  const member = workspace.staff.find((entry) => entry.id === (actorId ?? memberId));
  const role = adminStaffRoles.find((entry) => entry.value === member?.role)?.label;
  const currentPanel = rolePanels.find((entry) => entry.permission === panel)!;
  function navigate() {
    setOpenMobile(false);
    hapticFeedback("selection");
  }
  function menu(entries: StaffSidebarItem[], label: string) {
    return (
      <NavigationRail embedded expanded={!collapsed} narrow aria-label={label}>
        {entries.map((item) => {
          const destination = (
            <NavigationRailItem
              render={<DedicatedWorkspaceLink href={item.href} />}
              icon={
                collapsed ? (
                  <span className="relative">
                    <Icon name={item.icon} />
                    <span className="absolute -top-1 -right-1">{item.compactActivity}</span>
                  </span>
                ) : (
                  item.icon
                )
              }
              label={collapsed ? undefined : item.label}
              active={item.active}
              aria-label={
                collapsed
                  ? `${item.label}${item.count === undefined ? "" : `, ${item.count} ${item.countLabel ?? "items"}`}`
                  : undefined
              }
              onClick={navigate}
              trailing={
                collapsed ? undefined : (
                  <>
                    {item.activity}
                    {item.count !== undefined && (
                      <>
                        <Badge variant="secondary" aria-hidden="true">
                          <SlidingNumber value={item.count} />
                        </Badge>
                        <Typography as="span" className="sr-only">
                          {item.count} {item.countLabel}
                        </Typography>
                      </>
                    )}
                  </>
                )
              }
            />
          );
          return collapsed ? (
            <Tooltip key={item.href}>
              <TooltipTrigger render={destination} />
              <TooltipContent side="right">
                <Icon name={item.icon} />
                {item.label}
              </TooltipContent>
            </Tooltip>
          ) : (
            <span key={item.href} className="contents">
              {destination}
            </span>
          );
        })}
      </NavigationRail>
    );
  }
  return (
    <>
      <SidebarHeader>
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">
            <RolePanelLinks
              memberId={memberId}
              restaurantName={profile.name}
              current={panel}
              onNavigate={navigate}
            >
              <Icon name="restaurant" />
              <span className="grid min-w-0 flex-1 gap-1 text-left group-data-[collapsible=icon]:hidden">
                <Typography as="span" variant="S2" className="truncate">
                  {profile.name}
                </Typography>
                <Typography as="span" variant="Caption" tone="muted">
                  {currentPanel.label} workspace
                </Typography>
              </span>
              {!collapsed && canSwitchRolePanels(member) && <Icon name="expand_more" />}
            </RolePanelLinks>
          </div>
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close navigation"
              onClick={() => {
                setOpenMobile(false);
                hapticFeedback("selection");
              }}
            >
              <Icon name="close" />
            </Button>
          )}
        </div>
        {!collapsed && (
          <div className="flex items-start gap-2 px-4 py-3 text-on-surface-variant">
            <Icon name="location_on" />
            <div className="min-w-0">
              <Typography variant="B2" className="wrap-anywhere">
                {profile.outlet}
              </Typography>
              {context && (
                <Typography variant="Caption" tone="muted" className="mt-1 wrap-anywhere">
                  {context}
                </Typography>
              )}
            </div>
          </div>
        )}
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarGroup>{menu(items, `${currentPanel.label} navigation`)}</SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {utilities.length > 0 && <>{menu(utilities, `${currentPanel.label} tools`)}</>}
        {onLock && (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => {
                  setOpenMobile(false);
                  hapticFeedback("tap");
                  onLock();
                }}
                aria-label="Lock station"
                tooltip={{
                  children: (
                    <>
                      <Icon name="lock" />
                      Lock station
                    </>
                  ),
                }}
              >
                <Icon name="lock" />
                <Typography as="span" variant="S3">
                  Lock station
                </Typography>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href={localDemoMode ? "/account/password" : currentPanel.href} />}
              onClick={navigate}
              aria-label={`Your account${member ? `, ${member.name}` : ""}`}
              tooltip={{
                children: (
                  <>
                    <Icon name="person" />
                    {member?.name ?? "Your account"}
                  </>
                ),
              }}
            >
              <Icon name="person" />
              <span className="grid min-w-0 flex-1 gap-1">
                <Typography as="span" variant="S3" className="truncate">
                  {member?.name ?? currentPanel.label}
                </Typography>
                <Typography as="span" variant="Caption" tone="muted">
                  {role ?? currentPanel.label}
                </Typography>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {localDemoMode && !collapsed && (
          <div className="flex justify-start px-2">
            <LocalSignOut />
          </div>
        )}
      </SidebarFooter>
    </>
  );
}

export function StaffSidebarTrigger({ activity }: { activity?: ReactNode }) {
  const { isMobile, open, openMobile, toggleSidebar } = useSidebar();
  const expanded = isMobile ? openMobile : open;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={isMobile ? "Open navigation" : expanded ? "Collapse sidebar" : "Expand sidebar"}
      data-staff-navigation-trigger
      aria-expanded={expanded}
      onClick={() => {
        hapticFeedback("selection");
        toggleSidebar();
      }}
    >
      <span className="relative">
        <Icon name={isMobile ? "menu" : expanded ? "left_panel_close" : "left_panel_open"} />
        {isMobile && activity && <span className="absolute -top-1 -right-1">{activity}</span>}
      </span>
    </Button>
  );
}
