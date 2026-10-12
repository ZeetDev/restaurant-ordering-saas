import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";

type StaffAppShellProps = ComponentProps<"div"> & {
  sidebar: ReactNode;
  header?: ReactNode;
  children: ReactNode;
};

function StaffAppShell({ children, className, header, sidebar, ...props }: StaffAppShellProps) {
  return (
    <div
      {...props}
      data-slot="staff-app-shell"
      className={cn(
        "min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]",
        className,
      )}
    >
      <aside className="hidden min-h-dvh bg-sidebar text-sidebar-foreground lg:block">
        <div className="sticky top-0 h-dvh overflow-y-auto">{sidebar}</div>
      </aside>
      <div className="min-w-0">
        {header ? (
          <header className="sticky top-0 z-30 border-b border-border bg-card/96 backdrop-blur-sm">
            {header}
          </header>
        ) : null}
        <main>{children}</main>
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
      data-customer-theme="light"
      className={cn(
        "mx-auto min-h-dvh w-full max-w-205 overflow-x-clip bg-background text-foreground min-[821px]:border-x min-[821px]:border-border min-[821px]:shadow-[0_24px_80px_color-mix(in_srgb,var(--foreground)_8%,transparent)]",
        className,
      )}
    >
      {header ? (
        <header className="sticky top-0 z-30 bg-background/96 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
          {header}
        </header>
      ) : null}
      <main className={cn(bottomNavigation && (bottomNavigationExpanded ? "pb-44" : "pb-28"))}>
        {children}
      </main>
      {bottomNavigation ? (
        <nav
          aria-label="Customer navigation"
          className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-205 border-t border-border bg-background/96 px-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
        >
          {bottomNavigation}
        </nav>
      ) : null}
    </div>
  );
}

export { CustomerAppShell, StaffAppShell };
