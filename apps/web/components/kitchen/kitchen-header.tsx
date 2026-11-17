"use client";

import { IconClockHour3, IconVolume, IconVolumeOff } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { StaffClock } from "@workspace/ui/components/staff-clock";
import { StaffHeader } from "@workspace/ui/components/staff-header";
import type { ReactNode } from "react";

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
  const SoundIcon = soundEnabled ? IconVolume : IconVolumeOff;

  return (
    <StaffHeader
      title={title}
      description={description}
      navigationTrigger={navigationTrigger}
      actions={
        <>
          <Badge
            variant={disconnected ? "destructive" : "neutral"}
            className="min-h-(--height-sm) gap-2 px-4 text-sm"
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${disconnected ? "bg-restaurant-error" : "bg-primary"}`}
            />
            {disconnected ? "Offline preview" : "Design preview"}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            aria-label="Kitchen station sound"
            aria-pressed={soundEnabled}
            onClick={onToggleSound}
          >
            <SoundIcon aria-hidden="true" className="size-4" />
            Sound {soundEnabled ? "on" : "off"}
          </Button>
          <div className="flex min-h-(--height-sm) items-center gap-2 text-body font-semibold sm:ml-2 sm:border-l sm:border-border sm:pl-5">
            <IconClockHour3 aria-hidden="true" className="size-4 text-muted-foreground" />
            <StaffClock />
          </div>
        </>
      }
    />
  );
}
