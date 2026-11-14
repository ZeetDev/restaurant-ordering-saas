import { cn } from "@workspace/ui/lib/m3e/cn";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";

const noticeVariants = cva("flex gap-3 rounded-inset p-4 text-sm/6", {
  variants: {
    tone: {
      neutral: "bg-muted text-foreground",
      info: "bg-restaurant-info-soft text-restaurant-info",
      success: "bg-restaurant-success-soft text-restaurant-success-ink",
      warning: "bg-restaurant-warning-soft text-restaurant-warning-ink",
      error: "bg-restaurant-error-soft text-restaurant-error-ink",
    },
  },
  defaultVariants: {
    tone: "neutral",
  },
});

type NoticeProps = ComponentProps<"div"> &
  VariantProps<typeof noticeVariants> & {
    icon?: ReactNode;
    title?: ReactNode;
  };

function Notice({ children, className, icon, title, tone, ...props }: NoticeProps) {
  return (
    <div {...props} data-slot="notice" className={cn(noticeVariants({ tone }), className)}>
      {icon ? (
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-card/80"
        >
          {icon}
        </span>
      ) : null}
      <div className="min-w-0">
        {title ? <p className="font-semibold text-current">{title}</p> : null}
        <div className={cn(title && "mt-0.5 opacity-85")}>{children}</div>
      </div>
    </div>
  );
}

export { Notice, type NoticeProps, noticeVariants };
