"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";
import type { ComponentProps, ReactElement, Ref } from "react";

type RecordAction = {
  label: string;
  icon: string;
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
};

type RecordActionsMenuProps = {
  label: string;
  actions: readonly RecordAction[];
  trigger?: ReactElement;
  disabled?: boolean;
  ref?: Ref<HTMLButtonElement>;
  finalFocus?: ComponentProps<typeof DropdownMenuContent>["finalFocus"];
};

export function RecordActionsMenu({
  label,
  actions,
  trigger,
  disabled,
  ref,
  finalFocus,
}: RecordActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={ref}
        aria-label={label}
        disabled={disabled}
        render={
          trigger ?? (
            <Button variant="ghost" size="icon">
              <Icon name="more_vert" />
            </Button>
          )
        }
      />
      <DropdownMenuContent align="end" finalFocus={finalFocus}>
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.label}
            disabled={action.disabled}
            variant={action.destructive ? "destructive" : "default"}
            onClick={() => {
              hapticFeedback("selection");
              action.onSelect();
            }}
          >
            <Icon name={action.icon} />
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
