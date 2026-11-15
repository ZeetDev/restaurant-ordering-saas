"use client";

import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { tableName } from "@/lib/admin-access";
import { customerTablePreviewSlug } from "@/lib/customer-table-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { CustomerAppShell } from "@/components/layout/app-shell";
import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

export function AdminQrLanding({ number }: { number: number }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const table = state.tables.find((entry) => entry.number === number);
  const exists = !!table;
  return (
    <CustomerAppShell>
      <div className="grid min-h-dvh content-center gap-5 p-5 sm:p-6">
        <Icon name="qr_code_2" aria-hidden="true" className="size-10 text-primary" />
        <h1 className="text-headline-small font-bold">
          {!ready
            ? "Checking preview code…"
            : exists
              ? `${state.adminSetupDrafts.profile.value.name} · ${tableName(table)}`
              : "Table preview not found"}
        </h1>
        <p className="max-w-prose text-body-medium text-muted-foreground">
          {!ready
            ? "Loading this browser’s restaurant preview."
            : exists
              ? table.visitId
                ? "Open this table’s active preview visit to browse the menu, follow orders or request help."
                : table.enabled === false
                  ? "This table is disabled for new visits. Please ask your table team for help."
                  : "Staff need to start a visit for this table before you can order. Please ask your table team for help."
              : "This table is not in this browser’s preview. This code cannot start or change a visit."}
        </p>
        {ready && table?.visitId && (
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={`/r/${customerTablePreviewSlug(number)}`} />}
          >
            Open {tableName(table)} preview
          </Button>
        )}
        <NativeM3Card variant={"filled"}>
          <NativeM3CardContent>
            <p className="text-body-medium">
              Design preview · Shared only with panels in this browser. No real order, payment or
              visit is created.
            </p>
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
    </CustomerAppShell>
  );
}
