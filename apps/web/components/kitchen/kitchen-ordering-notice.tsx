"use client";

import { IconCheck, IconPlayerPause } from "@tabler/icons-react";
import { ActivityRecord } from "@workspace/ui/components/activity";
import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";

export function KitchenOrderingNotice() {
  const { orderingPaused, orderingRevision } = useKitchenPreview();
  if (!orderingPaused && !orderingRevision) return null;
  return (
    <div className="mx-auto mb-6 max-w-400">
      <ActivityRecord ids={["station:ordering"]}>
        <Notice
          tone={orderingPaused ? "warning" : "success"}
          icon={
            orderingPaused ? (
              <IconPlayerPause className="size-4" />
            ) : (
              <IconCheck className="size-4" />
            )
          }
          title={orderingPaused ? "Ordering paused" : "Ordering resumed"}
        >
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
              variant="outline"
              size="sm"
            >
              Ordering settings
            </Button>
          </div>
        </Notice>
      </ActivityRecord>
    </div>
  );
}
