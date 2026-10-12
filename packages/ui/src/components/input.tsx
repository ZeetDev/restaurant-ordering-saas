import { cn } from "cn";
import type { ComponentProps } from "react";

type InputProps = ComponentProps<"input">;

function Input({ className, type = "text", ...props }: InputProps) {
  return (
    <input
      {...props}
      type={type}
      data-slot="input"
      className={cn(
        "h-(--height-md) w-full rounded-control border border-input bg-card px-4 text-(length:--font-size-md) font-(weight:--font-weight-md) text-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_5%,transparent)] transition-[border-color,box-shadow,background-color] duration-200 ease-out outline-none placeholder:text-muted-foreground/80 hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-restaurant-error aria-invalid:ring-2 aria-invalid:ring-restaurant-error/20",
        className,
      )}
    />
  );
}

export { Input, type InputProps };
