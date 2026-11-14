import { cn } from "@workspace/ui/lib/m3e/cn";
import type { ComponentProps, ReactNode } from "react";

type StaffAppShellProps = ComponentProps<"div"> & {
  sidebar: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  sidebarExpanded?: boolean;
  sidebarId?: string;
};

function StaffAppShell({
  children,
  className,
  footer,
  header,
  sidebar,
  sidebarExpanded = true,
  sidebarId,
  ...props
}: StaffAppShellProps) {
  return (
    <div
      {...props}
      data-slot="staff-app-shell"
      className={cn(
        "min-h-dvh bg-background text-foreground [--staff-sidebar-width:15.5rem] lg:flex",
        className,
      )}
    >
      <aside
        id={sidebarId}
        data-expanded={sidebarExpanded}
        aria-hidden={!sidebarExpanded || undefined}
        inert={!sidebarExpanded}
        className={
          // eslint-disable-next-line better-tailwindcss/no-unknown-classes -- transitions-dev class is defined in sidebar-motion.css.
          "t-resize hidden min-h-dvh shrink-0 overflow-clip border-r border-border bg-card text-sidebar-foreground lg:block lg:w-(--staff-sidebar-width) lg:data-[expanded=false]:w-0 lg:data-[expanded=false]:border-r-0"
        }
      >
        <div className="sticky top-0 h-dvh w-(--staff-sidebar-width) overflow-y-auto">
          {sidebar}
        </div>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        {header ? <div className="sticky top-0 z-30">{header}</div> : null}
        <main className="flex-1">{children}</main>
        {footer}
      </div>
    </div>
  );
}

type CustomerAppShellProps = ComponentProps<"div"> & {
  header?: ReactNode;
  bottomNavigation?: ReactNode;
  bottomNavigationExpanded?: boolean;
  children: ReactNode;
};

function CustomerAppShell({
  bottomNavigation,
  bottomNavigationExpanded = false,
  children,
  className,
  header,
  ...props
}: CustomerAppShellProps) {
  return (
    <div
      {...props}
      data-slot="customer-app-shell"
      className={cn(
        "mx-auto min-h-dvh w-full max-w-205 overflow-x-clip bg-background text-foreground min-[821px]:border-x min-[821px]:border-border",
        className,
      )}
    >
      {header ? (
        <header className="sticky top-0 z-30 bg-background pt-[env(safe-area-inset-top)]">
          {header}
        </header>
      ) : null}
      <main
        className={cn(
          bottomNavigation &&
            (bottomNavigationExpanded
              ? "pb-[calc(12.5rem+env(safe-area-inset-bottom))]"
              : "pb-[calc(6.5rem+env(safe-area-inset-bottom))]"),
        )}
      >
        {children}
      </main>
      {bottomNavigation ? (
        <nav
          aria-label="Customer navigation"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto max-w-205 px-5 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] *:pointer-events-auto sm:px-6"
        >
          {bottomNavigation}
        </nav>
      ) : null}
    </div>
  );
}

export { CustomerAppShell, StaffAppShell };
