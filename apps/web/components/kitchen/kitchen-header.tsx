"use client";

import { type ReactNode } from "react";

import { StaffClock } from "@workspace/ui/behavior/staff-clock";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
// @icons volume_off volume_up
import { Icon } from "@workspace/ui/components/m3e/icon";

import { StaffHeader } from "@/components/layout/staff-header";

export function KitchenHeader({
  title,
  description,
  navigationTrigger,
  soundEnabled,
  onToggleSound,
  disconnected = false,
}: {
  title: string;
  description: string;
  navigationTrigger: ReactNode;
  soundEnabled: boolean;
  onToggleSound: () => void;
  disconnected?: boolean;
}) {
  const soundIconName = soundEnabled ? "volume_up" : "volume_off";

  return (
    <StaffHeader
      title={title}
      description={description}
      navigationTrigger={navigationTrigger}
      actions={
        <>
          <Badge
            variant={((value: string) =>
              value === "success" || value === "info" || value === "vegetarian" || value === "mild"
                ? "secondary"
                : value === "warning" || value === "medium"
                  ? "tertiary"
                  : value === "hot" || value === "nonVegetarian"
                    ? "destructive"
                    : value === "neutral"
                      ? "outline"
                      : "default")(disconnected ? "destructive" : "neutral")}
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${disconnected ? "bg-error" : "bg-primary"}`}
            />
            {disconnected ? "Offline preview" : "Design preview"}
          </Badge>
          <Button
            aria-label="Kitchen station sound"
            aria-pressed={soundEnabled}
            onClick={onToggleSound}
            variant={"outline"}
          >
            <Icon name={soundIconName} aria-hidden="true" className="size-4" />
            Sound {soundEnabled ? "on" : "off"}
          </Button>
          <div className="flex min-h-10 items-center gap-2 text-body-medium font-semibold sm:ml-2 sm:border-l sm:border-border sm:pl-5">
            <Icon name="schedule" aria-hidden="true" className="size-4 text-muted-foreground" />
            <StaffClock />
          </div>
        </>
      }
    ></StaffHeader>
  );
}
