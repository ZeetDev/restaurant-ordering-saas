"use client";

import { useActivity } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { adminConfigurationStatus } from "@/lib/admin-configuration";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { adminConfigurationLinks } from "@/data/static/admin-configuration";

import { AdminActivityBadge } from "./admin-activity";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminRecordsLoading } from "./admin-record-controls";
import { AdminPanelHeading } from "./admin-ui";

export function AdminSettingsOverview({ setup = false }: { setup?: boolean }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const { acknowledge } = useActivity();
  const { setupEdits, billingEdit, tableEdits, staffEdits, optionEdits, edits, importSession } =
    useAdminEdits();
  if (!ready) return <AdminRecordsLoading />;
  return (
    <div className="grid min-w-0 gap-6">
      <NativeM3Alert variant={"info"} role={"status"}>
        <NativeM3AlertTitle>
          {setup ? "Restaurant setup workspace" : "Settings overview"}
        </NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Manage shared preview settings, menu, tables and team from one place. Live service
          requires deployed authentication, restaurant data and verified payments.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2">
        {["Restaurant setup", "Menu & billing", "Team & devices"].map((group) => (
          <NativeM3Card key={group} variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading title={group} />
              <ul className="divide-y divide-border">
                {adminConfigurationLinks
                  .filter((link) => link.group === group)
                  .map((link) => {
                    const kind = link.kind;
                    const isDraft =
                      kind === "profile" ||
                      kind === "categories" ||
                      kind === "rules" ||
                      kind === "notifications";
                    const readiness = adminConfigurationStatus(state, kind);
                    const unsaved = isDraft
                      ? !!setupEdits[kind] ||
                        (kind === "categories" &&
                          (Object.keys(optionEdits).length > 0 ||
                            Object.keys(edits).length > 0 ||
                            !!(importSession && !importSession.completed)))
                      : kind === "billing"
                        ? !!billingEdit
                        : kind === "tables"
                          ? Object.keys(tableEdits).length > 0
                          : kind === "staff"
                            ? Object.keys(staffEdits).length > 0
                            : false;
                    const ids =
                      kind === "checklist"
                        ? ["config:preview-review"]
                        : isDraft || kind === "billing"
                          ? [`config:${kind}`]
                          : [];
                    return (
                      <li key={kind}>
                        <Link
                          href={link.href}
                          onClick={() => acknowledge(ids)}
                          className="flex min-h-20 flex-wrap items-center gap-3 rounded-md py-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="min-w-0 flex-1 basis-48">
                            <h3 className="text-title-large font-bold">{link.title}</h3>
                            <p className="mt-2 text-body-medium text-muted-foreground">
                              {link.description}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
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
                                  unsaved || !readiness.ready ? "warning" : "success",
                                )}
                              >
                                {unsaved ? "Unsaved changes" : readiness.label}
                              </Badge>
                              <AdminActivityBadge
                                ids={ids.length ? ids : undefined}
                                group={
                                  kind === "staff"
                                    ? "staff"
                                    : kind === "tables"
                                      ? "tables"
                                      : undefined
                                }
                              />
                            </div>
                            {!readiness.ready && (
                              <p className="mt-2 text-body-small text-muted-foreground">
                                {readiness.description}
                              </p>
                            )}
                          </div>
                          <Icon
                            name="arrow_forward"
                            aria-hidden="true"
                            className="size-5 shrink-0"
                          />
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </NativeM3CardContent>
          </NativeM3Card>
        ))}
      </div>
      <NativeM3Card variant={"outlined"}>
        <NativeM3CardContent>
          <AdminPanelHeading
            title="Operational records"
            description="Read shared order history and Cashier payment outcomes."
          />
          <div className="flex flex-wrap gap-3">
            {(
              [
                ["Orders & history", "/admin/orders"],
                ["Payments", "/admin/payments"],
                ["Admin dashboard", "/admin"],
              ] as const
            ).map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-5 text-label-large font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                {label}
                <Icon name="arrow_forward" aria-hidden="true" className="size-4" />
              </Link>
            ))}
          </div>
        </NativeM3CardContent>
      </NativeM3Card>
    </div>
  );
}
