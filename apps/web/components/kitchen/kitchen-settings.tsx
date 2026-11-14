"use client";

import { useRef, useState } from "react";

import {
  IconCheck,
  IconDeviceDesktop,
  IconInfoCircle,
  IconLock,
  IconLogout,
  IconPlayerPause,
  IconPlayerPlay,
  IconShieldCheck,
  IconWifiOff,
} from "@tabler/icons-react";
import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { kitchenStationPreview } from "@/data/static/kitchen";
import {
  kitchenAlertPreferences,
  kitchenConnectionPreview,
  kitchenSortOptions,
  kitchenThresholdOptions,
} from "@/data/static/kitchen-settings";

import { KitchenActivityBadge } from "./kitchen-activity";
import {
  KitchenPreferenceSelect,
  KitchenPreferenceSwitch,
  KitchenSoundTest,
} from "./kitchen-controls";
import { useKitchenPreview } from "./kitchen-preview-provider";
import styles from "./kitchen-workspace.module.css";

export function KitchenSettings() {
  const preview = useKitchenPreview();
  const { acknowledge } = useActivity();
  const [confirm, setConfirm] = useState<"pause" | "resume" | "logout" | null>(null);
  const [feedback, setFeedback] = useState("");
  const feedbackRef = useRef<HTMLDivElement>(null);
  const submitted = useRef(false);
  const station = kitchenStationPreview;
  useActivityOpened(
    preview.workspaceActive && preview.orderingRevision ? ["station:ordering"] : [],
    `kitchen-settings:${preview.viewRevision}`,
  );

  function showConfirmation(value: typeof confirm) {
    submitted.current = false;
    setConfirm(value);
  }
  const connectionFacts = [
    ["Station", station.stationName],
    ["Connection", "Connected preview"],
    ["Last sample sync", kitchenConnectionPreview.lastSync],
    ["Screen mode", "Desktop / tablet / mobile"],
    [
      "Queue order",
      kitchenSortOptions.find((option) => option.value === preview.preferences.queueSort)?.label ??
        "Oldest first",
    ],
  ];

  return (
    <div className={styles.workspace}>
      <section
        className={`${styles.panel} flex flex-wrap items-center justify-between gap-4`}
        aria-label="Kitchen station status"
      >
        <div>
          <h2 className="text-title-large font-bold">{station.stationName}</h2>
          <p className="mt-1 text-body-medium text-muted-foreground">
            {station.outletName} · Orders-only role
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={"outline"}>
            <IconDeviceDesktop aria-hidden="true" className="size-4" />
            Connected preview
          </Badge>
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
                      : "default")(preview.preferences.newOrderSound ? "success" : "neutral")}
          >
            Sound {preview.preferences.newOrderSound ? "on" : "off"}
          </Badge>
        </div>
      </section>

      <div className={styles.detailGrid}>
        <div className="grid min-w-0 gap-6">
          <section className={styles.panel} aria-labelledby="kitchen-alerts">
            <h2 id="kitchen-alerts" className="text-title-large font-bold">
              Alerts & attention
            </h2>
            <p className="mt-2 text-body-medium text-muted-foreground">
              Clear signals for a busy kitchen, with room to focus.
            </p>
            <div className="mt-5 divide-y divide-border">
              {kitchenAlertPreferences.map((item) => (
                <KitchenPreferenceSwitch
                  key={item.key}
                  label={item.label}
                  description={item.description}
                  checked={preview.preferences[item.key]}
                  onChange={(value) => {
                    preview.setPreferences({ [item.key]: value });
                    setFeedback(`${item.label} turned ${value ? "on" : "off"} for this preview.`);
                  }}
                />
              ))}
            </div>
            <div className="mt-5">
              <KitchenSoundTest />
            </div>
          </section>

          <section className={styles.panel} aria-labelledby="kitchen-service-behavior">
            <h2 id="kitchen-service-behavior" className="text-title-large font-bold">
              Service behavior
            </h2>
            <p className="mt-2 text-body-medium text-muted-foreground">
              Changes apply immediately across this kitchen preview.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <KitchenPreferenceSelect
                label="Default queue order"
                value={preview.preferences.queueSort}
                options={kitchenSortOptions}
                onChange={(value) => {
                  preview.setPreferences({
                    queueSort: value as typeof preview.preferences.queueSort,
                  });
                  setFeedback("Default queue order updated. The queue now uses this preference.");
                }}
              />
              <KitchenPreferenceSelect
                label="Attention threshold"
                value={String(preview.preferences.attentionMinutes)}
                options={kitchenThresholdOptions}
                onChange={(value) => {
                  preview.setPreferences({ attentionMinutes: Number(value) });
                  setFeedback(`Attention threshold set to ${value} minutes.`);
                }}
              />
            </div>
            <div className="mt-6">
              <NativeM3Alert variant={"default"} role={"status"}>
                {<IconShieldCheck className="size-4" />}
                <NativeM3AlertTitle>{"Ready-ticket cleanup"}</NativeM3AlertTitle>
                <NativeM3AlertDescription>
                  Ready tickets leave the kitchen queue only after floor staff confirm pickup.
                  Serving stays with the floor team; kitchen cannot remove ready tickets or mark
                  them served.
                </NativeM3AlertDescription>
              </NativeM3Alert>
            </div>
          </section>
        </div>

        <div className="grid min-w-0 gap-6">
          <section className={styles.panel} aria-labelledby="kitchen-device-health">
            <h2 id="kitchen-device-health" className="text-title-large font-bold">
              Device & connection
            </h2>
            <p className="mt-2 text-body-medium text-muted-foreground">
              Fixed sample connection information for this station.
            </p>
            <dl className="mt-5 divide-y divide-border">
              {connectionFacts.map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <Button
              render={<Link href="/kitchen/connection-lost" />}
              nativeButton={false}
              onClick={() => preview.setConnected(false)}
              variant={"outline"}
            >
              <IconWifiOff aria-hidden="true" className="size-4" />
              Preview connection loss
            </Button>
          </section>

          <ActivityRecord ids={["station:ordering"]}>
            <section className={styles.panel} aria-labelledby="kitchen-pause-heading">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 id="kitchen-pause-heading" className="text-title-large font-bold">
                  {preview.orderingPaused ? "Ordering paused" : "Pause new food orders"}
                </h2>
                <KitchenActivityBadge eventId="station:ordering" interactive />
              </div>
              <p className="mb-5 text-body-medium text-muted-foreground">
                {preview.orderingPaused
                  ? "New food submissions are paused in this preview. Existing tickets can still be prepared and handed over to floor staff."
                  : "Use when the kitchen cannot accept more food orders. Existing tickets and service requests remain active."}
              </p>
              <Button
                onClick={() => showConfirmation(preview.orderingPaused ? "resume" : "pause")}
                variant={preview.orderingPaused ? "default" : "destructive"}
              >
                {preview.orderingPaused ? (
                  <IconPlayerPlay aria-hidden="true" className="size-4" />
                ) : (
                  <IconPlayerPause aria-hidden="true" className="size-4" />
                )}
                {preview.orderingPaused ? "Resume ordering" : "Pause ordering"}
              </Button>
            </section>
          </ActivityRecord>

          <section className={styles.panel} aria-labelledby="kitchen-station-account">
            <h2 id="kitchen-station-account" className="text-title-large font-bold">
              Station account
            </h2>
            <p className="mt-2 text-body-medium text-muted-foreground">
              {station.stationName} · {station.outletName}
            </p>
            <p className="mt-3 text-body-small text-muted-foreground">
              Lock or end the preview session when you leave the station. No real staff session is
              changed.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={() => preview.setSession("locked")} variant={"outline"}>
                <IconLock aria-hidden="true" className="size-4" />
                Lock
              </Button>
              <Button onClick={() => showConfirmation("logout")} variant={"outline"}>
                <IconLogout aria-hidden="true" className="size-4" />
                Log out
              </Button>
            </div>
          </section>
        </div>
      </div>
      <div
        ref={feedbackRef}
        role="status"
        aria-atomic="true"
        tabIndex={-1}
        className="outline-none"
      >
        {feedback && (
          <NativeM3Alert variant={"default"} role={"status"}>
            {<IconCheck className="size-4" />}
            <NativeM3AlertDescription>{feedback}</NativeM3AlertDescription>
          </NativeM3Alert>
        )}
      </div>
      <p className="text-body-small text-muted-foreground">
        Preferences stay in this kitchen preview while navigating. Reloading restores the defaults.
      </p>

      <Dialog
        open={confirm !== null && preview.workspaceActive}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      >
        <DialogContent
          finalFocus={() =>
            document.getElementById("kitchen-session-title") ??
            document.getElementById("kitchen-connection-title") ??
            (submitted.current ? feedbackRef.current : true)
          }
        >
          <DialogHeader>
            <DialogTitle>
              {confirm === "logout"
                ? "End this preview session?"
                : confirm === "pause"
                  ? "Pause new food orders?"
                  : "Resume food ordering?"}
            </DialogTitle>
            <DialogDescription>
              {confirm === "logout"
                ? "Your sample tickets, menu changes, and preferences stay in the preview. You can return without signing in."
                : confirm === "pause"
                  ? "New food submissions will be paused in this design preview. Existing kitchen tickets and service requests stay active."
                  : "New food submissions will be enabled in the design preview. No real orders will be created."}
            </DialogDescription>
          </DialogHeader>
          <NativeM3Alert variant={"default"} role={"status"}>
            {<IconInfoCircle className="size-4" />}
            <NativeM3AlertDescription>
              This control updates ordering for customer, floor staff, and cashier previews.
            </NativeM3AlertDescription>
          </NativeM3Alert>
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Cancel</DialogClose>
            <Button
              onClick={() => {
                submitted.current = true;
                if (confirm === "logout") {
                  setConfirm(null);
                  preview.setSession("signed-out");
                } else {
                  acknowledge(["station:ordering"]);
                  if (preview.setOrderingPaused(confirm === "pause")) return;
                  setFeedback(
                    confirm === "pause"
                      ? "Preview: new food ordering paused. Existing tickets remain active."
                      : "Preview: food ordering resumed.",
                  );
                  setConfirm(null);
                }
              }}
              variant={confirm === "resume" ? "default" : "destructive"}
            >
              {confirm === "logout"
                ? "End preview session"
                : confirm === "pause"
                  ? "Confirm pause"
                  : "Confirm resume"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
