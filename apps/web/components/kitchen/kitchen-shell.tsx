"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarRightCollapse,
  IconLock,
  IconLogout,
  IconMenu2,
  IconX,
} from "@tabler/icons-react";
import { useActivity } from "@workspace/ui/components/activity";
import { StaffAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import {
  NavigationDrawer,
  NavigationDrawerPanel,
  NavigationDrawerTrigger,
} from "@workspace/ui/components/navigation-drawer";
import { Notice } from "@workspace/ui/components/notice";

import { RestaurantRoleAlerts } from "@/components/restaurant-role-alerts";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { getKitchenPage, kitchenStationPreview } from "@/data/static/kitchen";

import { KitchenActivityBadge } from "./kitchen-activity";
import { KitchenConnectionLost } from "./kitchen-connection-lost";
import { KitchenFooter } from "./kitchen-footer";
import { KitchenHeader } from "./kitchen-header";
import { KitchenOrderingNotice } from "./kitchen-ordering-notice";
import { KitchenPreviewProvider, useKitchenPreview } from "./kitchen-preview-provider";
import { KitchenSidebar } from "./kitchen-sidebar";

export function KitchenShell({ children }: { children: ReactNode }) {
  const actorId = useDedicatedActor();
  return (
    <KitchenPreviewProvider actorId={actorId}>
      <KitchenShellContent>{children}</KitchenShellContent>
    </KitchenPreviewProvider>
  );
}

function KitchenShellContent({ children }: { children: ReactNode }) {
  const { unseen } = useActivity();
  const { preferences, session, setSession, setPreferences, disconnected, actionError } =
    useKitchenPreview();
  const pathname = usePathname();
  const page = getKitchenPage(pathname);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const sidebarId = useId();
  const lockHeading = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setNavigationOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (session !== "active") lockHeading.current?.focus();
    else if (disconnected) document.getElementById("kitchen-connection-title")?.focus();
  }, [session, disconnected]);

  function lockStation() {
    setNavigationOpen(false);
    setSession("locked");
  }

  return (
    <>
      <div hidden={session !== "active"} inert={session !== "active"}>
        <NavigationDrawer
          open={navigationOpen && session === "active"}
          onOpenChange={setNavigationOpen}
        >
          <a
            href="#kitchen-content"
            className="sr-only fixed top-3 left-3 z-50 rounded-control bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
          >
            Skip to content
          </a>
          <StaffAppShell
            className="[--staff-sidebar-width:17.5rem] [&>aside]:border-sidebar-border [&>aside]:bg-sidebar"
            sidebarExpanded={sidebarExpanded}
            sidebarId={sidebarId}
            sidebar={
              <KitchenSidebar
                pathname={disconnected ? "/kitchen" : pathname}
                soundEnabled={preferences.newOrderSound}
                onLock={lockStation}
              />
            }
            header={
              <KitchenHeader
                title={disconnected ? "Kitchen Queue" : page.title}
                description={
                  disconnected
                    ? "Saved sample tickets remain readable while changes are paused."
                    : pathname === "/kitchen/empty"
                      ? "A quiet kitchen, ready for the next rush."
                      : page.description
                }
                soundEnabled={preferences.newOrderSound}
                disconnected={disconnected}
                onToggleSound={() => setPreferences({ newOrderSound: !preferences.newOrderSound })}
                navigationTrigger={
                  <>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="hidden lg:inline-flex"
                      aria-label={
                        sidebarExpanded
                          ? "Hide kitchen sidebar"
                          : unseen.length
                            ? "Show kitchen sidebar, new activity"
                            : "Show kitchen sidebar"
                      }
                      aria-controls={sidebarId}
                      aria-expanded={sidebarExpanded}
                      onClick={() => setSidebarExpanded((expanded) => !expanded)}
                    >
                      <span className="relative">
                        {sidebarExpanded ? (
                          <IconLayoutSidebarLeftCollapse aria-hidden="true" className="size-5" />
                        ) : (
                          <IconLayoutSidebarRightCollapse aria-hidden="true" className="size-5" />
                        )}
                        {!sidebarExpanded && (
                          <span className="absolute -top-1 -right-1 flex">
                            <KitchenActivityBadge compact group="all" />
                          </span>
                        )}
                      </span>
                    </Button>
                    <NavigationDrawerTrigger
                      label={
                        unseen.length
                          ? "Open kitchen navigation, new activity"
                          : "Open kitchen navigation"
                      }
                    >
                      <span className="relative">
                        <IconMenu2 aria-hidden="true" className="size-5" />
                        <span className="absolute -top-1 -right-1 flex">
                          <KitchenActivityBadge compact group="all" />
                        </span>
                      </span>
                    </NavigationDrawerTrigger>
                  </>
                }
              />
            }
            footer={<KitchenFooter />}
          >
            <div
              id="kitchen-content"
              ref={content}
              tabIndex={-1}
              className="p-5 outline-none sm:p-6 lg:p-8"
            >
              <div hidden={disconnected} inert={disconnected}>
                <KitchenOrderingNotice />
                {actionError && (
                  <Notice tone="error" role="alert" className="mb-5">
                    {actionError}
                  </Notice>
                )}
                <RestaurantRoleAlerts
                  role="kitchen"
                  active={session === "active" && !disconnected}
                  soundEnabled={preferences.newOrderSound}
                  attentionMinutes={preferences.attentionMinutes}
                />
                {children}
              </div>
              {disconnected && <KitchenConnectionLost />}
            </div>
          </StaffAppShell>
          <NavigationDrawerPanel
            title="Kitchen navigation"
            finalFocus={() =>
              document.getElementById("kitchen-session-title") ??
              document.getElementById("kitchen-connection-title") ??
              true
            }
            closeLabel="Close kitchen navigation"
            closeIcon={<IconX aria-hidden="true" className="size-5" />}
          >
            <KitchenSidebar
              pathname={disconnected ? "/kitchen" : pathname}
              soundEnabled={preferences.newOrderSound}
              onLock={lockStation}
              mobile
              onNavigate={() => setNavigationOpen(false)}
            />
          </NavigationDrawerPanel>
        </NavigationDrawer>
      </div>
      {session !== "active" && (
        <div className="flex min-h-dvh flex-col bg-background">
          <main className="grid flex-1 place-items-center p-5">
            <div className="w-full max-w-sm space-y-5 text-center">
              {session === "locked" ? (
                <IconLock
                  aria-hidden="true"
                  className="mx-auto size-10 text-primary"
                  stroke={1.5}
                />
              ) : (
                <IconLogout
                  aria-hidden="true"
                  className="mx-auto size-10 text-primary"
                  stroke={1.5}
                />
              )}
              <h1
                id="kitchen-session-title"
                ref={lockHeading}
                tabIndex={-1}
                className="text-title font-bold outline-none"
              >
                {session === "locked" ? "Preview station locked" : "Preview session ended"}
              </h1>
              <p className="text-body text-muted-foreground">
                {kitchenStationPreview.stationName} · {kitchenStationPreview.restaurantName}
              </p>
              <p className="text-body text-muted-foreground">
                Your sample tickets, menu changes, and preferences are preserved. No staff sign-in
                is required to return to this preview.
              </p>
              <Button
                className="w-full"
                onClick={() => {
                  setSession("active");
                  window.requestAnimationFrame(() => content.current?.focus());
                }}
              >
                Return to kitchen preview
              </Button>
            </div>
          </main>
          <KitchenFooter />
        </div>
      )}
    </>
  );
}
