"use client";

import { type ComponentProps, type ReactNode, useEffect } from "react";
import { usePathname } from "next/navigation";

import { Sidebar, useSidebar } from "@workspace/ui/components/m3e/sidebar";

export function StaffAppShell({
  children,
  footer,
  header,
  sidebar,
  active = true,
  ...props
}: Omit<ComponentProps<"div">, "className" | "style"> & {
  sidebar: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  active?: boolean;
}) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, isMobile, active, setOpenMobile]);
  return (
    <div {...props} data-slot="staff-app-shell" className="flex min-h-dvh w-full">
      <Sidebar
        collapsible="icon"
        finalFocus={() =>
          document.querySelector<HTMLButtonElement>("[data-staff-navigation-trigger]") ?? true
        }
      >
        {sidebar}
      </Sidebar>
      <div className="min-w-0 flex-1">
        {header}
        <main>{children}</main>
        {footer}
      </div>
    </div>
  );
}
export function CustomerAppShell({
  children,
  header,
  bottomNavigation,
  bottomNavigationExpanded = false,
  ...props
}: Omit<ComponentProps<"div">, "className" | "style"> & {
  header?: ReactNode;
  bottomNavigation?: ReactNode;
  bottomNavigationExpanded?: boolean;
}) {
  return (
    <div {...props} data-slot="customer-app-shell" className="mx-auto min-h-dvh w-full max-w-205">
      <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)]">{header}</header>
      <main
        className={bottomNavigation ? (bottomNavigationExpanded ? "pb-48" : "pb-24") : undefined}
      >
        {children}
      </main>
      {bottomNavigation ? (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-205 pb-[env(safe-area-inset-bottom)]">
          {bottomNavigation}
        </div>
      ) : null}
    </div>
  );
}
