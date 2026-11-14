import { IconArrowLeft } from "@tabler/icons-react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Surface } from "@workspace/ui/components/surface";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { type AdminPage, adminWorkspacePreview } from "@/data/static/admin";

export function AdminSectionPreview({ page }: { page: AdminPage }) {
  const dashboard = page.href === "/admin";
  return (
    <Surface
      className="grid min-h-80 content-center justify-items-center gap-4 px-5 py-12 text-center sm:px-8 sm:py-16"
      variant="flat"
    >
      <span
        aria-hidden="true"
        className="grid size-14 place-items-center rounded-full bg-secondary-container text-lg font-bold text-on-secondary-container"
      >
        {adminWorkspacePreview.restaurantInitials}
      </span>
      <h2 className="text-heading font-bold">
        {dashboard ? `Welcome, ${adminWorkspacePreview.ownerName.split(" ")[0]}` : page.title}
      </h2>
      <p className="max-w-prose text-body text-muted-foreground">
        {dashboard ? "Manage your menu, tables and team from one workspace." : page.preview}
      </p>
      <Badge variant="neutral">{dashboard ? "Admin shell preview" : "Section preview"}</Badge>
      <p className="max-w-prose text-caption text-muted-foreground">
        {dashboard
          ? "Choose a section from the navigation. Dashboard content is coming next."
          : "This section is ready for its detailed screen design."}
      </p>
      {!dashboard && (
        <Button nativeButton={false} variant="outline" render={<Link href="/admin" />}>
          <IconArrowLeft aria-hidden="true" className="size-4" />
          Back to dashboard
        </Button>
      )}
    </Surface>
  );
}
