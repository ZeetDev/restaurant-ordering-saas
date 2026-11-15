"use client";

import { useState } from "react";

import { useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { adminReviewSignature, adminReviewSteps } from "@/lib/admin-configuration";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { adminLiveRequirements } from "@/data/static/admin-configuration";

import { AdminActivityBadge } from "./admin-activity";
import { AdminConfirm } from "./admin-confirm";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminRecordsLoading } from "./admin-record-controls";
import { AdminPanelHeading, AdminValue } from "./admin-ui";

export function AdminLaunchChecklist() {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const { setupEdits, billingEdit, tableEdits, staffEdits, edits, optionEdits, importSession } =
    useAdminEdits();
  const unsaved =
    !!billingEdit ||
    [setupEdits, tableEdits, staffEdits, edits, optionEdits].some(
      (entry) => Object.keys(entry).length > 0,
    ) ||
    !!(importSession && !importSession.completed);
  const steps = adminReviewSteps(state);
  const signature = adminReviewSignature(state);
  const reviewed = steps.filter((step) => step.reviewed).length;
  const complete = state.adminPreviewReview === signature && reviewed === steps.length;
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<string | null>(null);
  useActivityOpened(ready ? ["config:preview-review"] : [], `admin-checklist:${ready}`);
  if (!ready) return <AdminRecordsLoading />;
  return (
    <div className="grid min-w-0 gap-6">
      <NativeM3Alert variant={"info"} role={"status"}>
        <NativeM3AlertTitle>{"Preview review, not live activation"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Use this checklist to record a manual review of the saved design setup. Checks do not
          prove backend readiness, payment connectivity, deployment or hardware health.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      {error && (
        <NativeM3Alert variant={"destructive"} role={"alert"}>
          <NativeM3AlertDescription>{error}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      {unsaved && (
        <NativeM3Alert variant={"tertiary"} role={"status"}>
          <NativeM3AlertTitle>{"Unsaved forms remain open"}</NativeM3AlertTitle>
          <NativeM3AlertDescription>
            Save or explicitly discard your unfinished Admin forms before completing this review.
            The checklist tracks saved versions only.
          </NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title="Go-live checklist"
            description="Each check records the saved version you reviewed. Relevant changes reopen that check."
          >
            <Badge
              variant={((value: string) =>
                value === "success" ||
                value === "info" ||
                value === "vegetarian" ||
                value === "mild"
                  ? "secondary"
                  : value === "warning" || value === "medium"
                    ? "tertiary"
                    : value === "hot" || value === "nonVegetarian"
                      ? "destructive"
                      : value === "neutral"
                        ? "outline"
                        : "default")(complete ? "success" : "neutral")}
            >
              <AdminValue value={reviewed} /> / <AdminValue value={steps.length} /> reviewed
            </Badge>
          </AdminPanelHeading>
          <ol className="divide-y divide-border">
            {steps.map((step) => (
              <li
                key={step.id}
                className="flex min-w-0 flex-wrap items-start gap-4 py-5 first:pt-0"
              >
                <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                  <Checkbox
                    checked={step.reviewed}
                    disabled={!step.available || unsaved}
                    aria-label={`Mark ${step.title} reviewed for its current saved version`}
                    onCheckedChange={(checked) => {
                      try {
                        restaurantPreview.dispatch({
                          type: "adminSetupReview",
                          id: step.id,
                          expectedRevision: step.revision,
                          checked,
                        });
                        setError("");
                      } catch (cause) {
                        setError(
                          cause instanceof Error
                            ? cause.message
                            : "This review step changed. Reopen it and try again.",
                        );
                      }
                    }}
                  ></Checkbox>
                </label>
                <div className="min-w-0 flex-1 basis-56">
                  <h3 className="text-title-large font-bold">{step.title}</h3>
                  <p className="mt-2 text-body-medium text-muted-foreground">{step.description}</p>
                  <Badge
                    variant={((value: string) =>
                      value === "success" ||
                      value === "info" ||
                      value === "vegetarian" ||
                      value === "mild"
                        ? "secondary"
                        : value === "warning" || value === "medium"
                          ? "tertiary"
                          : value === "hot" || value === "nonVegetarian"
                            ? "destructive"
                            : value === "neutral"
                              ? "outline"
                              : "default")(
                      step.reviewed ? "success" : step.available ? "neutral" : "warning",
                    )}
                  >
                    {step.reviewed
                      ? "Reviewed"
                      : step.available
                        ? "To review"
                        : "Needs setup or testing"}
                  </Badge>
                  <div className="mt-2">
                    <AdminActivityBadge ids={step.activityIds} interactive />
                  </div>
                </div>
                <Button nativeButton={false} render={<Link href={step.href} />} variant={"outline"}>
                  Review setup
                  <Icon name="arrow_forward" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <Button
              disabled={unsaved || reviewed !== steps.length || complete}
              onClick={() => setConfirmation(signature)}
            >
              {complete ? "Preview review completed" : "Complete preview review"}
            </Button>
            <AdminActivityBadge ids={["config:preview-review"]} interactive />
          </div>
          {complete && (
            <NativeM3Alert variant={"default"} role={"status"}>
              {<Icon name="check" className="size-5" />}
              <NativeM3AlertTitle>{"Saved design versions reviewed"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                The preview review is recorded. Live ordering is still unavailable; the requirements
                below remain separate.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
          {!complete && state.adminPreviewReview && (
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              <NativeM3AlertDescription>
                Saved configuration changed after the last completion. Review the changed steps and
                complete a new preview review.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          )}
        </NativeM3CardContent>
      </NativeM3Card>
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title="Required before live service"
            description="These are implementation and verification requirements, not checkboxes that activate service."
          />
          <ul className="grid gap-4">
            {adminLiveRequirements.map((text) => (
              <li key={text} className="flex gap-3 text-body-medium">
                <span
                  aria-hidden="true"
                  className="mt-1 size-2 shrink-0 rounded-full bg-muted-foreground"
                />
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button disabled>Enable live ordering</Button>
            <p className="text-body-medium text-muted-foreground">
              Unavailable in the design preview.
            </p>
          </div>
        </NativeM3CardContent>
      </NativeM3Card>
      <AdminConfirm
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
        title="Complete the preview review?"
        description="Record your review of these saved design versions. This does not deploy the restaurant, enable public ordering or confirm real payment/hardware readiness."
        action="Record preview completion"
        onConfirm={() => {
          try {
            restaurantPreview.dispatch({
              type: "adminPreviewReview",
              expectedSignature: confirmation ?? "",
            });
            acknowledge(["config:preview-review"]);
            setError("");
          } catch (cause) {
            setError(
              cause instanceof Error
                ? cause.message
                : "The saved setup changed. Review it before completing.",
            );
          }
          setConfirmation(null);
        }}
      />
    </div>
  );
}
