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
  ...props
}: Omit<ComponentProps<"div">, "className" | "style"> & {
  header?: ReactNode;
  bottomNavigation?: ReactNode;
}) {
  return (
    <div
      {...props}
      data-slot="customer-app-shell"
      className="mx-auto flex min-h-dvh w-full max-w-205 flex-col bg-surface text-on-surface"
    >
      {header ? (
        <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface pt-[env(safe-area-inset-top)]">
          {header}
        </header>
      ) : null}
      <main className="min-w-0 flex-1">{children}</main>
      {bottomNavigation ? (
        <footer className="sticky bottom-0 z-30 border-t border-outline-variant bg-surface-container pb-[env(safe-area-inset-bottom)]">
          {bottomNavigation}
        </footer>
      ) : null}
    </div>
  );
}
