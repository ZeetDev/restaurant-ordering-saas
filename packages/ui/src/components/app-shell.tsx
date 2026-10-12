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
      className={cn(
        "mx-auto min-h-dvh w-full max-w-205 overflow-x-clip bg-background text-foreground min-[821px]:border-x min-[821px]:border-border",
        className,
      )}
    >
      {header ? (
        <header className="sticky top-0 z-30 border-b border-border/60 bg-background pt-[env(safe-area-inset-top)]">
          {header}
        </header>
      ) : null}
      <main
        className={cn(
          bottomNavigation &&
            (bottomNavigationExpanded
              ? "pb-[calc(12rem+env(safe-area-inset-bottom))]"
              : "pb-[calc(7rem+env(safe-area-inset-bottom))]"),
        )}
      >
        {children}
      </main>
      {bottomNavigation ? (
        <nav
          aria-label="Customer navigation"
          className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-205 border-t border-border/70 bg-card px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-(--customer-nav-shadow) sm:px-6"
        >
          {bottomNavigation}
        </nav>
      ) : null}
    </div>
  );
}

export { CustomerAppShell, StaffAppShell };
