"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { StaffAppShell } from "@/components/layout/app-shell";
import { RestaurantRoleAlerts } from "@/components/restaurant-role-alerts";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { getKitchenPage, kitchenStationPreview } from "@/data/static/kitchen";

import { KitchenActivityBadge } from "./kitchen-activity";
import { KitchenConnectionLost } from "./kitchen-connection-lost";
import { KitchenFooter } from "./kitchen-footer";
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

// @icons volume_off volume_up wifi_off
function KitchenShellContent({ children }: { children: ReactNode }) {
  const { preferences, session, setSession, setPreferences, disconnected, actionError } =
    useKitchenPreview();
  const soundAllowed = useRestaurantPreview().adminSetupDrafts.notifications.value.sound;
  const stationSound = soundAllowed && preferences.newOrderSound;
  const pathname = usePathname();
  const page = getKitchenPage(pathname);
  const lockHeading = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (session !== "active") lockHeading.current?.focus();
    else if (disconnected) document.getElementById("kitchen-connection-title")?.focus();
  }, [session, disconnected]);

  function lockStation() {
    setSession("locked");
  }

  return (
    <>
      <div hidden={session !== "active"} inert={session !== "active"} className="min-w-0 flex-1">
        <>
          <a
            href="#kitchen-content"
            className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
          >
            Skip to content
          </a>
          <StaffAppShell
            active={session === "active"}
            sidebar={
              <KitchenSidebar
                pathname={disconnected ? "/kitchen" : pathname}
                soundEnabled={preferences.newOrderSound}
                onLock={lockStation}
              />
            }
            header={{
              title: disconnected ? "Kitchen Queue" : page.title,
              navigationActivity: <KitchenActivityBadge compact group="all" />,
              context: disconnected
                ? [{ icon: "wifi_off", label: "Offline preview", tone: "error" }]
                : [{ icon: "info", label: "Design preview" }],
              action: (
                <Button
                  type="button"
                  size="md"
                  variant={stationSound ? "tonal" : "outlined"}
                  aria-pressed={stationSound}
                  disabled={!soundAllowed}
                  onClick={() => {
                    hapticFeedback("selection");
                    setPreferences({ newOrderSound: !preferences.newOrderSound });
                  }}
                >
                  <Icon name={stationSound ? "volume_up" : "volume_off"} aria-hidden="true" />
                  {soundAllowed ? "Station sound" : "Sound off in Admin"}
                </Button>
              ),
            }}
            footer={<KitchenFooter />}
          >
            <div id="kitchen-content" ref={content} tabIndex={-1} className="outline-none">
              <div hidden={disconnected} inert={disconnected}>
                <KitchenOrderingNotice />
                {actionError && (
                  <NativeM3Alert variant={"destructive"} role={"alert"}>
                    <NativeM3AlertDescription>{actionError}</NativeM3AlertDescription>
                  </NativeM3Alert>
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
        </>
      </div>
      {session !== "active" && (
        <div className="flex min-h-dvh flex-col bg-background">
          <main className="grid flex-1 place-items-center p-5">
            <div className="w-full max-w-sm space-y-5 text-center">
              {session === "locked" ? (
                <Icon name="lock" aria-hidden="true" className="mx-auto size-10 text-primary" />
              ) : (
                <Icon name="logout" aria-hidden="true" className="mx-auto size-10 text-primary" />
              )}
              <h1
                id="kitchen-session-title"
                ref={lockHeading}
                tabIndex={-1}
                className="text-headline-small font-bold outline-none"
              >
                {session === "locked" ? "Preview station locked" : "Preview session ended"}
              </h1>
              <p className="text-body-medium text-muted-foreground">
                {kitchenStationPreview.stationName} · {kitchenStationPreview.restaurantName}
              </p>
              <p className="text-body-medium text-muted-foreground">
                Your sample tickets, menu changes, and preferences are preserved. No staff sign-in
                is required to return to this preview.
              </p>
              <Button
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
