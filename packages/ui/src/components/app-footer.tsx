import { cn } from "@workspace/ui/lib/m3e/cn";
import type { ComponentProps, ReactNode } from "react";

type AppFooterProps = ComponentProps<"footer"> & {
  icon?: ReactNode;
  secondary?: ReactNode;
};

function AppFooter({ children, className, icon, secondary, ...props }: AppFooterProps) {
  return (
    <footer
      {...props}
      data-slot="app-footer"
      className={cn(
        "border-t border-border bg-card px-5 py-4 text-xs/5 text-muted-foreground sm:px-6 lg:px-8",
        className,
      )}
    >
      <div className="mx-auto flex max-w-400 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-center gap-2">
          {icon ? (
            <span className="shrink-0" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <p>{children}</p>
        </div>
        {secondary ? <p>{secondary}</p> : null}
      </div>
    </footer>
  );
}

export { AppFooter };
