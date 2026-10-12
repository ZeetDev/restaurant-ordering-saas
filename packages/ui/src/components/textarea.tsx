import { cn } from "cn";
import type { ComponentProps } from "react";

type TextareaProps = ComponentProps<"textarea">;

function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      {...props}
      data-slot="textarea"
      className={cn(
        "min-h-28 w-full resize-y rounded-control border border-input bg-card px-4 py-3 text-sm/6 text-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_5%,transparent)] transition-[border-color,box-shadow,background-color] duration-200 ease-out outline-none placeholder:text-muted-foreground/80 hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-restaurant-error aria-invalid:ring-2 aria-invalid:ring-restaurant-error/20",
        className,
      )}
    />
  );
}

export { Textarea, type TextareaProps };
