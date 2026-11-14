import { Description, Text } from "@workspace/ui/components/typography";
import { cn } from "@workspace/ui/lib/m3e/cn";
import type { ComponentProps, ReactNode } from "react";

type StaffHeaderProps = Omit<ComponentProps<"header">, "title"> & {
  title: string;
  description?: string;
  context?: ReactNode;
  actions?: ReactNode;
  navigationTrigger?: ReactNode;
};

function StaffHeader({
  title,
  description,
  context,
  actions,
  navigationTrigger,
  className,
  ...props
}: StaffHeaderProps) {
  return (
    <header
      {...props}
      data-slot="staff-header"
      className={cn(
        "sticky top-0 z-30 border-b border-border bg-card pt-[env(safe-area-inset-top)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-5 sm:px-6 lg:px-8">
        <div className="min-w-0 flex-[1_1_18rem]">
          <div className="flex items-center gap-4">
            {navigationTrigger}
            <div className="flex min-w-0 flex-1 flex-col items-start">
              <Text as="h1" variant="title" className="min-w-0 wrap-anywhere">
                {title}
              </Text>
              {description ? <Description className="mt-1">{description}</Description> : null}
            </div>
          </div>
          {context ? <div className="mt-3 flex flex-wrap items-center gap-2">{context}</div> : null}
        </div>
        {actions ? (
          <div className="flex max-w-full flex-wrap items-center gap-2 sm:gap-3">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}

export { StaffHeader, type StaffHeaderProps };
