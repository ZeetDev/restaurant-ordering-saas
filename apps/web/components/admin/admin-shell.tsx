"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { StaffAppShell } from "@/components/layout/app-shell";
import { useDedicatedActor } from "@/components/service/dedicated-workspace-boundary";

import { adminNavigation, adminWorkspacePreview, getAdminPage } from "@/data/static/admin";
import { adminPageTitles } from "@/data/static/admin-configuration";
import { adminStaffRoles } from "@/data/static/admin-staff";

import { AdminFooter } from "./admin-footer";
import { AdminFeedback, AdminPreviewProvider } from "./admin-preview-provider";
import { AdminSidebar } from "./admin-sidebar";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <AdminPreviewProvider>
      <AdminWorkspace>{children}</AdminWorkspace>
    </AdminPreviewProvider>
  );
}

function AdminWorkspace({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const state = useRestaurantPreview();
  const actorId = useDedicatedActor();
  const actor = state.staff.find((member) => member.id === actorId);
  const role = adminStaffRoles.find((entry) => entry.value === actor?.role)?.label;
  const currentPage = getAdminPage(pathname) ?? adminNavigation[0];
  const title =
    adminPageTitles[pathname] ??
    (pathname.startsWith("/admin/menu/")
      ? "Edit menu item"
      : pathname.startsWith("/admin/tables/")
        ? "Table setup & QR print"
        : pathname.startsWith("/admin/staff/")
          ? pathname.endsWith("/access")
            ? "Staff access"
            : "Edit staff member"
          : currentPage.title);

  return (
    <>
      <a
        href="#admin-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to content
      </a>
      <StaffAppShell
        sidebar={<AdminSidebar pathname={pathname} />}
        header={{
          title,
          context: [
            { icon: "location_on", label: state.adminSetupDrafts.profile.value.outlet },
            { icon: "verified_user", label: role ?? adminWorkspacePreview.role },
          ],
        }}
        footer={<AdminFooter />}
      >
        <div id="admin-content" tabIndex={-1} className="outline-none">
          <AdminFeedback />
          {children}
        </div>
      </StaffAppShell>
    </>
  );
}
