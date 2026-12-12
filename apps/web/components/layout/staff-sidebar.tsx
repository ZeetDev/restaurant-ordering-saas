"use client";

import { type ReactNode, useCallback, useState } from "react";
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
  SidebarGroupLabel,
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
  footerWidget,
  onLock,
}: {
  panel: (typeof rolePanels)[number]["permission"];
  memberId: string;
  context: string;
  items: StaffSidebarItem[];
  utilities?: StaffSidebarItem[];
  footerWidget?: ReactNode;
  onLock?: () => void;
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const [navigationScrolled, setNavigationScrolled] = useState(false);
  const [moreBelow, setMoreBelow] = useState(false);
  const observeScroll = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const update = () => {
      setNavigationScrolled(element.scrollTop > 0);
      setMoreBelow(element.scrollHeight - element.clientHeight - element.scrollTop > 1);
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    element.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, []);
  const actorId = useDedicatedActor();
  const workspace = useRestaurantPreview();
  const savedProfile = workspace.adminSetupDrafts.profile;
  const details = localDemoMode ? workspace.localOnboarding.details : undefined;
  const restaurantName =
    savedProfile.revision > 0
      ? savedProfile.value.name
      : details?.name.trim() || (localDemoMode ? "Your restaurant" : savedProfile.value.name);
  const outlet = localDemoMode && savedProfile.revision === 0 ? "" : savedProfile.value.outlet;
  const member = workspace.staff.find((entry) => entry.id === (actorId ?? memberId));
  const accountName =
    member?.role === "owner" && details?.ownerName.trim() ? details.ownerName.trim() : member?.name;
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
      <SidebarHeader
        className={`shrink-0 border-b ${navigationScrolled ? "border-outline-variant" : "border-transparent"}`}
      >
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 px-4 py-1">
              <Icon name="restaurant" />
              {!collapsed && (
                <div className="min-w-0">
                  <Typography variant="S2" className="wrap-anywhere">
                    {restaurantName}
                  </Typography>
                  <Typography variant="Caption" tone="muted" className="mt-1">
                    {currentPanel.label} workspace
                  </Typography>
                </div>
              )}
            </div>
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
        {!collapsed && panel !== "manage" && !localDemoMode && (
          <div className="flex items-start gap-2 px-4 py-3 text-on-surface-variant">
            <Icon name="location_on" />
            <div className="min-w-0">
              <Typography variant="B2" className="wrap-anywhere">
                {outlet}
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
      <div className="relative flex min-h-0 flex-1 flex-col">
        <SidebarContent ref={observeScroll}>
          <div className="flex shrink-0 flex-col gap-2">
            {canSwitchRolePanels(member) && (
              <SidebarGroup>
                <SidebarGroupLabel>Panels</SidebarGroupLabel>
                <RolePanelLinks memberId={memberId} current={panel} onNavigate={navigate} />
              </SidebarGroup>
            )}
            {canSwitchRolePanels(member) && <SidebarSeparator />}
            <SidebarGroup>
              <SidebarGroupLabel>{currentPanel.label} workspace</SidebarGroupLabel>
              {menu(items, `${currentPanel.label} navigation`)}
            </SidebarGroup>
            <SidebarSeparator />
            <SidebarGroup className="shrink-0">
              <SidebarGroupLabel>Account &amp; settings</SidebarGroupLabel>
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
              <NavigationRail embedded expanded={!collapsed} narrow aria-label="Account">
                <NavigationRailItem
                  icon="person"
                  label={collapsed ? undefined : (accountName ?? currentPanel.label)}
                  trailing={
                    collapsed ? undefined : (
                      <Badge variant="outline">{role ?? currentPanel.label}</Badge>
                    )
                  }
                  render={<Link href={localDemoMode ? "/account/password" : currentPanel.href} />}
                  onClick={navigate}
                  aria-label={`Your account${accountName ? `, ${accountName}` : ""}`}
                />
              </NavigationRail>
            </SidebarGroup>
            <SidebarFooter className="shrink-0">
              {!collapsed && footerWidget}
              {localDemoMode && !collapsed && <LocalSignOut fullWidth />}
            </SidebarFooter>
          </div>
        </SidebarContent>
        {moreBelow && (
          <div
            data-slot="sidebar-scroll-hint"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-sidebar to-transparent"
          />
        )}
      </div>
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
      shape="square"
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
