import { cn } from "cn";
import type { ComponentProps } from "react";

function Field({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} data-slot="field" className={cn("grid gap-2", className)} />;
}

function FieldLabel({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      {...props}
      data-slot="field-label"
      className={cn("text-sm font-semibold text-foreground", className)}
    />
  );
}

function FieldDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      {...props}
      data-slot="field-description"
      className={cn("text-xs/5 text-muted-foreground", className)}
    />
  );
}

function FieldError({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      {...props}
      data-slot="field-error"
      className={cn("text-xs/5 font-medium text-restaurant-error-ink", className)}
    />
  );
}

export { Field, FieldDescription, FieldError, FieldLabel };
