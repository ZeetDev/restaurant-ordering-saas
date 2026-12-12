"use client";

import * as React from "react";

import { OTPInput, OTPInputContext } from "input-otp";

import { cn } from "../../lib/m3e/cn";
import { type ControlSize, controlSquares } from "../../lib/m3e/control-sizes";

import { RemoveIcon } from "./symbols";

function InputOTP({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<typeof OTPInput> & {
  containerClassName?: string;
}) {
  return (
    <OTPInput
      data-slot="input-otp"
      containerClassName={cn("flex items-center has-disabled:opacity-38", containerClassName)}
      spellCheck={false}
      className={cn("disabled:cursor-not-allowed", className)}
      {...props}
    />
  );
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-group"
      className={cn(
        "flex items-center gap-control-icon-gap has-aria-invalid:border-control-outline-error",
        className,
      )}
      {...props}
    />
  );
}

function InputOTPSlot({
  index,
  size = "default",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  index: number;
  size?: ControlSize;
}) {
  const inputOTPContext = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {};

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(
        "relative flex items-center justify-center rounded-md border-(length:--border-width-control) border-control-outline bg-transparent text-headline-small text-on-surface transition-shape outline-none aria-invalid:border-control-outline-error data-[active=true]:z-10 data-[active=true]:border-control-outline-focus data-[active=true]:shadow-[inset_0_0_0_1px_var(--md-sys-color-primary)] data-[active=true]:aria-invalid:border-control-outline-error",
        controlSquares[size],
        className,
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-6 w-0.5 animate-caret-blink bg-primary duration-1000" />
        </div>
      )}
    </div>
  );
}

function InputOTPSeparator({ ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-separator"
      className="flex items-center [&_svg:not([class*='size-'])]:size-4"
      role="separator"
      {...props}
    >
      <RemoveIcon />
    </div>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
