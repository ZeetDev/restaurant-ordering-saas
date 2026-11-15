"use client";

import { ActivityRecord } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";

export function KitchenOrderingNotice() {
  const { orderingPaused, orderingRevision } = useKitchenPreview();
  if (!orderingPaused && !orderingRevision) return null;
  return (
    <div className="mx-auto mb-6 max-w-400">
      <ActivityRecord ids={["station:ordering"]}>
        <NativeM3Alert variant={"default"} role={"status"}>
          {orderingPaused ? (
            <Icon name="pause" className="size-4" />
          ) : (
            <Icon name="check" className="size-4" />
          )}
          <NativeM3AlertTitle>
            {orderingPaused ? "Ordering paused" : "Ordering resumed"}
          </NativeM3AlertTitle>
          <NativeM3AlertDescription>
            <div className="flex flex-wrap items-center gap-3">
              <p>
                {orderingPaused
                  ? "New food submissions are paused in this preview. Existing tickets remain active."
                  : "New food ordering is enabled in this preview."}
              </p>
              <KitchenActivityBadge eventId="station:ordering" interactive />
              <Button
                render={<Link href="/kitchen/settings" />}
                nativeButton={false}
                variant={"outline"}
              >
                Ordering settings
              </Button>
            </div>
          </NativeM3AlertDescription>
        </NativeM3Alert>
      </ActivityRecord>
    </div>
  );
}
