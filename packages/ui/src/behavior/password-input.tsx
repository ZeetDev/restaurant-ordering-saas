"use client";

import { type ComponentProps, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/m3e/input-group";

export function PasswordInput({
  visibilityLabel = "password",
  leftIcon,
  rightIcon,
  ...props
}: Omit<ComponentProps<typeof InputGroupInput>, "type" | "className" | "style"> & {
  visibilityLabel?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <InputGroup>
      {leftIcon && <InputGroupAddon align="inline-start">{leftIcon}</InputGroupAddon>}
      <InputGroupInput {...props} type={visible ? "text" : "password"}></InputGroupInput>
      {rightIcon && <InputGroupAddon align="inline-end">{rightIcon}</InputGroupAddon>}
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-sm"
          aria-label={`${visible ? "Hide" : "Show"} ${visibilityLabel}`}
          aria-pressed={visible}
          disabled={props.disabled}
          onClick={() => {
            hapticFeedback("selection");
            setVisible((value) => !value);
          }}
        >
          <Icon name={visible ? "visibility_off" : "visibility"}></Icon>
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
