"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { StaffAppShell } from "@/components/layout/app-shell";
import { StaffSidebarTrigger } from "@/components/layout/staff-sidebar";

import { adminNavigation, getAdminPage } from "@/data/static/admin";
import { adminConfigurationHeaders } from "@/data/static/admin-configuration";

import { AdminFooter } from "./admin-footer";
import { AdminHeader } from "./admin-header";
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
  const currentPage = getAdminPage(pathname) ?? adminNavigation[0];
  const page = pathname.startsWith("/admin/menu/")
    ? {
        ...currentPage,
        title: pathname === "/admin/menu/new" ? "Create menu item" : "Edit menu item",
        description: "Create a clear menu item, save a draft or publish it in the preview.",
      }
    : currentPage;
  const configurationHeader = adminConfigurationHeaders[pathname];
  const detailPage = configurationHeader
    ? { ...page, ...configurationHeader }
    : pathname === "/admin/settings/payments"
      ? {
          ...page,
          title: "Payment & bill settings",
          description: "Review proposed payment methods and a sample bill before saving a draft.",
        }
      : pathname === "/admin/menu/options"
        ? {
            ...page,
            title: "Options & add-ons",
            description: "Configure simple choices and extras for your menu items.",
          }
        : pathname === "/admin/menu/import"
          ? {
              ...page,
              title: "Menu import / upload",
              description: "Review every row before adding it to your menu.",
            }
          : pathname.startsWith("/admin/tables/")
            ? {
                ...page,
                title:
                  pathname === "/admin/tables/print"
                    ? "Table QR print preview"
                    : pathname === "/admin/tables/new"
                      ? "Add table"
                      : "Table setup & QR print",
                description: "Review physical table setup and permanent QR identity.",
              }
            : pathname.startsWith("/admin/staff/")
              ? {
                  ...page,
                  title:
                    pathname === "/admin/staff/new"
                      ? "Add staff member"
                      : pathname.endsWith("/access")
                        ? "Staff access"
                        : "Edit staff member",
                  description: pathname.endsWith("/access")
                    ? "Generate personal setup links and review assigned access."
                    : "Review individual account details and primary role responsibilities.",
                }
              : page;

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
        header={<AdminHeader page={detailPage} navigationTrigger={<StaffSidebarTrigger />} />}
        footer={<AdminFooter />}
      >
        <div
          id="admin-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-400 p-5 outline-none sm:p-6 lg:p-8"
        >
          <AdminFeedback />
          {children}
        </div>
      </StaffAppShell>
    </>
  );
}
