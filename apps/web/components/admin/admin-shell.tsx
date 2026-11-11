"use client";

import { type ReactNode, useEffect, useId, useState } from "react";
import { usePathname } from "next/navigation";

import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarRightCollapse,
  IconMenu2,
  IconX,
} from "@tabler/icons-react";
import { StaffAppShell } from "@workspace/ui/components/app-shell";
import { Button } from "@workspace/ui/components/button";
import {
  NavigationDrawer,
  NavigationDrawerPanel,
  NavigationDrawerTrigger,
} from "@workspace/ui/components/navigation-drawer";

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
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const sidebarId = useId();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setNavigationOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <NavigationDrawer open={navigationOpen} onOpenChange={setNavigationOpen}>
      <a
        href="#admin-content"
        className="sr-only fixed top-3 left-3 z-50 rounded-control bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only"
      >
        Skip to content
      </a>
      <StaffAppShell
        className="[--staff-sidebar-width:17.5rem] [&>aside]:border-sidebar-border [&>aside]:bg-sidebar"
        sidebarId={sidebarId}
        sidebarExpanded={sidebarExpanded}
        sidebar={<AdminSidebar pathname={pathname} />}
        header={
          <AdminHeader
            page={detailPage}
            navigationTrigger={
              <>
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="hidden lg:inline-flex"
                  aria-label={sidebarExpanded ? "Hide admin sidebar" : "Show admin sidebar"}
                  aria-controls={sidebarId}
                  aria-expanded={sidebarExpanded}
                  onClick={() => setSidebarExpanded((value) => !value)}
                >
                  {sidebarExpanded ? (
                    <IconLayoutSidebarLeftCollapse aria-hidden="true" className="size-5" />
                  ) : (
                    <IconLayoutSidebarRightCollapse aria-hidden="true" className="size-5" />
                  )}
                </Button>
                <NavigationDrawerTrigger label="Open admin navigation">
                  <IconMenu2 aria-hidden="true" className="size-5" />
                </NavigationDrawerTrigger>
              </>
            }
          />
        }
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
      <NavigationDrawerPanel
        title="Admin navigation"
        closeLabel="Close admin navigation"
        closeIcon={<IconX aria-hidden="true" className="size-5" />}
      >
        <AdminSidebar pathname={pathname} mobile onNavigate={() => setNavigationOpen(false)} />
      </NavigationDrawerPanel>
    </NavigationDrawer>
  );
}
