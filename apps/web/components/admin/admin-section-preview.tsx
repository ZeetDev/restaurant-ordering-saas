import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { type AdminPage, adminWorkspacePreview } from "@/data/static/admin";

export function AdminSectionPreview({ page }: { page: AdminPage }) {
  const dashboard = page.href === "/admin";
  return (
    <NativeM3Card variant={"outlined"}>
      <NativeM3CardContent>
        <span
          aria-hidden="true"
          className="grid size-14 place-items-center rounded-full bg-secondary-container text-lg font-bold text-on-secondary-container"
        >
          {adminWorkspacePreview.restaurantInitials}
        </span>
        <h2 className="text-title-large font-bold">
          {dashboard ? `Welcome, ${adminWorkspacePreview.ownerName.split(" ")[0]}` : page.title}
        </h2>
        <p className="max-w-prose text-body-medium text-muted-foreground">
          {dashboard ? "Manage your menu, tables and team from one workspace." : page.preview}
        </p>
        <Badge variant={"outline"}>{dashboard ? "Admin shell preview" : "Section preview"}</Badge>
        <p className="max-w-prose text-body-small text-muted-foreground">
          {dashboard
            ? "Choose a section from the navigation. Dashboard content is coming next."
            : "This section is ready for its detailed screen design."}
        </p>
        {!dashboard && (
          <Button nativeButton={false} render={<Link href="/admin" />} variant={"outline"}>
            <Icon name="arrow_back" aria-hidden="true" className="size-4" />
            Back to dashboard
          </Button>
        )}
      </NativeM3CardContent>
    </NativeM3Card>
  );
}
