"use client";

import * as React from "react";

import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/m3e/cn";
import { controlHeights, type ControlSize } from "../../lib/m3e/control-sizes";

import { Button } from "./button";
import { Input } from "./input";
import { Textarea } from "./textarea";

function InputGroup({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: ControlSize }) {
  return (
    <div
      data-slot="input-group"
      data-size={size}
      role="group"
      className={cn(
        "group/input-group relative flex w-full min-w-0 items-center rounded-control-field border-(length:--border-width-control) border-control-outline bg-transparent text-control-value transition-shape outline-none hover:border-control-outline-hover in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-data-[align=block-end]:rounded-md has-data-[align=block-start]:rounded-md has-[[data-slot=input-group-control]:focus-visible]:border-control-outline-focus has-[[data-slot=input-group-control]:focus-visible]:shadow-[inset_0_0_0_1px_var(--md-sys-color-primary)] has-[[data-slot][aria-invalid=true]]:border-control-outline-error has-[textarea]:h-auto has-[textarea]:rounded-control-field has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-2 has-[>[data-align=inline-start]]:[&>input]:pl-2",
        controlHeights[size],
        "[--input-group-inner:calc(var(--control-height)-2px)] *:data-[align=inline-end]:py-0 *:data-[align=inline-start]:py-0 **:data-[slot=input-group-button]:max-h-(--input-group-inner) [&_input[data-slot=input-group-control]]:h-full [&_input[data-slot=input-group-control]]:py-0",
        (size === "xs" || size === "sm") &&
          "**:data-[slot=input-group-control]:text-control-value-compact [&_[data-slot=input-group-addon]_svg]:size-control-icon-compact",
        className,
      )}
      {...props}
    />
  );
}

const inputGroupAddonVariants = cva(
  "flex h-auto cursor-text items-center justify-center gap-control-icon-gap py-control-padding-block-standard text-control-label text-on-surface-variant select-none group-data-[disabled=true]/input-group:opacity-38 **:data-[slot=kbd]:px-1.5 [&>svg:not([class*='size-'])]:size-control-icon-standard",
  {
    variants: {
      align: {
        "inline-start":
          "order-first pl-control-padding-inline-compact has-[>button]:ml-1 has-[>kbd]:ml-[-0.15rem]",
        "inline-end":
          "order-last pr-control-padding-inline-compact has-[>button]:mr-1 has-[>kbd]:mr-[-0.15rem]",
        "block-start":
          "order-first w-full justify-start px-control-padding-inline-compact pt-3 group-has-[>input]/input-group:pt-3 [.border-b]:pb-3",
        "block-end":
          "order-last w-full justify-start px-control-padding-inline-compact pb-3 group-has-[>input]/input-group:pb-3 [.border-t]:pt-3",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  },
);

function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(e) => {
        if (e.target instanceof HTMLElement && e.target.closest("button")) {
          return;
        }
        e.currentTarget.parentElement?.querySelector("input")?.focus();
      }}
      {...props}
    />
  );
}

const inputGroupButtonVariants = cva(
  "flex items-center gap-control-icon-gap rounded-control-round text-control-label shadow-none",
  {
    variants: {
      size: {
        xs: "h-control-xs gap-1 px-control-padding-inline-compact [&>svg:not([class*='size-'])]:size-4",
        sm: controlHeights.sm,
        md: controlHeights.md,
        lg: controlHeights.lg,
        default: controlHeights.default,
        "icon-xs": "size-control-xs p-0 has-[>svg]:p-0",
        "icon-sm": "size-control-sm p-0 has-[>svg]:p-0",
        "icon-md": "size-control-md p-0",
        "icon-lg": "size-control-lg p-0",
        icon: "size-control-md p-0",
      },
    },
    defaultVariants: {
      size: "xs",
    },
  },
);

function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> &
  VariantProps<typeof inputGroupButtonVariants> & {
    type?: "button" | "submit" | "reset";
  }) {
  return (
    <Button
      type={type}
      data-size={size}
      size={size}
      variant={variant}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  );
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex items-center gap-control-icon-gap text-control-value-compact text-on-surface-variant [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function InputGroupInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn(
        "flex-1 rounded-none border-0 bg-transparent shadow-none! ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

function InputGroupTextarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <Textarea
      data-slot="input-group-control"
      className={cn(
        "flex-1 resize-none rounded-none border-0 bg-transparent py-control-padding-block-standard shadow-none! ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
};
