import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { MouseEventHandler, ReactNode } from "react";

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-(length:--font-size-xs) leading-none font-(--font-weight-xs) whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 aria-invalid:ring-destructive/30 [&>svg]:pointer-events-none [&>svg]:size-3.5 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
        secondary: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
        neutral: "bg-slate-100 text-slate-700 dark:bg-slate-950 dark:text-slate-300",
        destructive:
          "bg-rose-100 text-rose-700 focus-visible:ring-rose-500 dark:bg-rose-950 dark:text-rose-300",
        outline: "bg-slate-100 text-slate-700 dark:bg-slate-950 dark:text-slate-300",
        ghost: "bg-transparent text-slate-600 dark:text-slate-300",
        link: "bg-transparent px-0 text-emerald-700 underline underline-offset-4 dark:text-emerald-300",
        success:
          "bg-emerald-100 text-emerald-700 focus-visible:ring-emerald-500 dark:bg-emerald-950 dark:text-emerald-300",
        warning:
          "bg-amber-100 text-amber-800 focus-visible:ring-amber-500 dark:bg-amber-950 dark:text-amber-300",
        info: "bg-sky-100 text-sky-700 focus-visible:ring-sky-500 dark:bg-sky-950 dark:text-sky-300",
        vegetarian:
          "bg-emerald-100 text-emerald-700 focus-visible:ring-emerald-500 dark:bg-emerald-950 dark:text-emerald-300",
        nonVegetarian:
          "bg-rose-100 text-rose-700 focus-visible:ring-rose-500 dark:bg-rose-950 dark:text-rose-300",
        mild: "bg-sky-100 text-sky-700 focus-visible:ring-sky-500 dark:bg-sky-950 dark:text-sky-300",
        medium:
          "bg-orange-100 text-orange-700 focus-visible:ring-orange-500 dark:bg-orange-950 dark:text-orange-300",
        hot: "bg-red-100 text-red-700 focus-visible:ring-red-500 dark:bg-red-950 dark:text-red-300",
      },
      size: {
        sm: "h-5 gap-1 px-2 text-[0.6875rem] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:size-3",
        default: "h-6",
        lg: "h-7 px-3 text-(length:--font-size-sm) has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&>svg]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type BadgeProps = useRender.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    children?: ReactNode;
    dot?: boolean;
    onRemove?: MouseEventHandler<HTMLButtonElement>;
    removeLabel?: string;
  };

function Badge({
  children,
  className,
  dot = false,
  onRemove,
  removeLabel = "Remove badge",
  variant = "default",
  size = "default",
  render,
  ...props
}: BadgeProps) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant, size }), className),
        children: (
          <>
            {dot ? <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> : null}
            {children}
            {onRemove ? (
              <button
                type="button"
                aria-label={removeLabel}
                onClick={onRemove}
                className="-mr-1 ml-0.5 grid size-4 place-items-center rounded-full text-current/70 focus-visible:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor">
                  <path d="m4.5 4.5 7 7m0-7-7 7" strokeWidth="1.75" strokeLinecap="round" />
                </svg>
              </button>
            ) : null}
          </>
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "badge",
      variant,
      size,
    },
  });
}

export { Badge, type BadgeProps, badgeVariants };
