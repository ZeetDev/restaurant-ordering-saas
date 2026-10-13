import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { MouseEventHandler, ReactNode } from "react";

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-[0.65rem] border px-2.5 text-(length:--font-size-xs) font-(weight:--font-weight-xs) leading-none whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive aria-invalid:ring-destructive/30 dark:shadow-[0_2px_0_rgb(0_0_0_/_0.28),0_4px_8px_rgb(0_0_0_/_0.22)] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&>svg]:pointer-events-none [&>svg]:size-3.5 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border-violet-300 bg-linear-to-b from-violet-50 to-violet-100 text-violet-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(167_139_250_/_0.45),0_5px_10px_rgb(124_58_237_/_0.16)] dark:border-violet-700 dark:from-violet-950 dark:to-violet-950 dark:text-violet-300",
        secondary:
          "border-sky-300 bg-linear-to-b from-sky-50 to-sky-100 text-sky-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(125_211_252_/_0.5),0_5px_10px_rgb(14_165_233_/_0.14)] dark:border-sky-700 dark:from-sky-950 dark:to-sky-950 dark:text-sky-300",
        neutral:
          "border-slate-300 bg-linear-to-b from-slate-50 to-slate-100 text-slate-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(148_163_184_/_0.4),0_5px_10px_rgb(71_85_105_/_0.12)] dark:border-slate-700 dark:from-slate-950 dark:to-slate-950 dark:text-slate-300",
        destructive:
          "border-rose-300 bg-linear-to-b from-rose-50 to-rose-100 text-rose-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(253_164_175_/_0.5),0_5px_10px_rgb(244_63_94_/_0.14)] focus-visible:ring-rose-500 dark:border-rose-700 dark:from-rose-950 dark:to-rose-950 dark:text-rose-300",
        outline:
          "border-slate-300 bg-linear-to-b from-slate-50 to-slate-100 text-slate-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(148_163_184_/_0.3)] dark:border-slate-700 dark:from-slate-950 dark:to-slate-950 dark:text-slate-300",
        ghost: "border-transparent bg-transparent text-slate-600 dark:text-slate-300",
        link: "border-transparent bg-transparent px-0 text-emerald-700 underline underline-offset-4 dark:text-emerald-300",
        success:
          "border-emerald-300 bg-linear-to-b from-emerald-50 to-emerald-100 text-emerald-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(110_231_183_/_0.5),0_5px_10px_rgb(16_185_129_/_0.14)] focus-visible:ring-emerald-500 dark:border-emerald-700 dark:from-emerald-950 dark:to-emerald-950 dark:text-emerald-300",
        warning:
          "border-amber-300 bg-linear-to-b from-amber-50 to-amber-100 text-amber-800 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(252_211_77_/_0.5),0_5px_10px_rgb(245_158_11_/_0.14)] focus-visible:ring-amber-500 dark:border-amber-700 dark:from-amber-950 dark:to-amber-950 dark:text-amber-300",
        info: "border-sky-300 bg-linear-to-b from-sky-50 to-sky-100 text-sky-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(125_211_252_/_0.5),0_5px_10px_rgb(14_165_233_/_0.14)] focus-visible:ring-sky-500 dark:border-sky-700 dark:from-sky-950 dark:to-sky-950 dark:text-sky-300",
        vegetarian:
          "border-emerald-300 bg-linear-to-b from-emerald-50 to-emerald-100 text-emerald-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(110_231_183_/_0.5),0_5px_10px_rgb(16_185_129_/_0.14)] focus-visible:ring-emerald-500 dark:border-emerald-700 dark:from-emerald-950 dark:to-emerald-950 dark:text-emerald-300",
        nonVegetarian:
          "border-rose-300 bg-linear-to-b from-rose-50 to-rose-100 text-rose-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(253_164_175_/_0.5),0_5px_10px_rgb(244_63_94_/_0.14)] focus-visible:ring-rose-500 dark:border-rose-700 dark:from-rose-950 dark:to-rose-950 dark:text-rose-300",
        mild: "border-sky-300 bg-linear-to-b from-sky-50 to-sky-100 text-sky-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(125_211_252_/_0.5),0_5px_10px_rgb(14_165_233_/_0.14)] focus-visible:ring-sky-500 dark:border-sky-700 dark:from-sky-950 dark:to-sky-950 dark:text-sky-300",
        medium:
          "border-orange-300 bg-linear-to-b from-orange-50 to-orange-100 text-orange-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(253_186_116_/_0.5),0_5px_10px_rgb(249_115_22_/_0.14)] focus-visible:ring-orange-500 dark:border-orange-700 dark:from-orange-950 dark:to-orange-950 dark:text-orange-300",
        hot: "border-red-300 bg-linear-to-b from-red-50 to-red-100 text-red-700 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.9),0_2px_0_rgb(252_165_165_/_0.5),0_5px_10px_rgb(239_68_68_/_0.14)] focus-visible:ring-red-500 dark:border-red-700 dark:from-red-950 dark:to-red-950 dark:text-red-300",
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
