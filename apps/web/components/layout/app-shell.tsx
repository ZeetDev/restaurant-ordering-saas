"use client";

import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { Sidebar, useSidebar } from "@workspace/ui/components/m3e/sidebar";

import { StaffHeader, type StaffHeaderProps } from "./staff-header";

export function StaffAppShell({
  children,
  footer,
  header,
  sidebar,
  active = true,
  ...props
}: Omit<ComponentProps<"div">, "className" | "style"> & {
  sidebar: ReactNode;
  header: StaffHeaderProps;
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
        <StaffHeader {...header} />
        <main data-slot="staff-content" className="mx-auto w-full max-w-400 p-5 sm:p-6 lg:p-8">
          {children}
        </main>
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
  const headerRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const [stickyChrome, setStickyChrome] = useState(true);
  useEffect(() => {
    // Large text and the software keyboard must leave room to reach the content.
    const measure = () => {
      const height =
        (headerRef.current?.offsetHeight ?? 0) + (footerRef.current?.offsetHeight ?? 0);
      setStickyChrome(height < window.innerHeight * 0.6);
    };
    const observer = new ResizeObserver(measure);
    if (headerRef.current) observer.observe(headerRef.current);
    if (footerRef.current) observer.observe(footerRef.current);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return (
    <div
      {...props}
      data-slot="customer-app-shell"
      className="mx-auto flex min-h-dvh w-full max-w-205 flex-col bg-surface text-on-surface"
    >
      {header ? (
        <header
          ref={headerRef}
          className={`${stickyChrome ? "sticky top-0" : "relative"} z-30 border-b border-outline-variant bg-surface pt-[env(safe-area-inset-top)]`}
        >
          {header}
        </header>
      ) : null}
      <main className="min-w-0 flex-1">{children}</main>
      {bottomNavigation ? (
        <footer
          ref={footerRef}
          className={`${stickyChrome ? "sticky bottom-0" : "relative"} z-30 overflow-visible border-t border-outline-variant bg-surface-container pb-[env(safe-area-inset-bottom)]`}
        >
          {bottomNavigation}
        </footer>
      ) : null}
    </div>
  );
}
