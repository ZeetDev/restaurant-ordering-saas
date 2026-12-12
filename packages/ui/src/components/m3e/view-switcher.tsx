"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/m3e/toggle-group";
import { IconTooltip, TooltipProvider } from "@workspace/ui/components/m3e/tooltip";

type ViewSwitcherProps<Value extends string> = {
  label?: string;
  options: readonly { value: Value; label: string; icon: string; disabled?: boolean }[];
  value: Value;
  onValueChange: (value: Value) => void;
  disabled?: boolean;
};

export function ViewSwitcher<Value extends string>({
  label = "View",
  options,
  value,
  onValueChange,
  disabled,
}: ViewSwitcherProps<Value>) {
  return (
    <TooltipProvider>
      <ToggleGroup
        aria-label={label}
        value={[value]}
        spacing={0}
        disabled={disabled}
        onValueChange={([next]) => {
          const option = options.find((entry) => entry.value === next);
          if (!option || option.value === value) return;
          hapticFeedback("selection");
          onValueChange(option.value);
        }}
      >
        {options.map((option) => (
          <IconTooltip
            key={option.value}
            icon={option.icon}
            label={option.label}
            render={
              <ToggleGroupItem
                value={option.value}
                disabled={option.disabled}
                aria-label={option.label}
              >
                <Icon name={option.icon} />
              </ToggleGroupItem>
            }
          />
        ))}
      </ToggleGroup>
    </TooltipProvider>
  );
}
