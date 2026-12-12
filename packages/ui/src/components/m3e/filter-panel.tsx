"use client";

import {
  type ComponentProps,
  type Dispatch,
  type ReactNode,
  type Ref,
  type SetStateAction,
  useState,
} from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/m3e/sheet";
import { useIsMobile } from "@workspace/ui/hooks/use-mobile";
import { cn } from "@workspace/ui/lib/m3e/cn";

type FilterPanelProps<Filters> = {
  title?: string;
  value: Filters;
  defaultValue: Filters;
  onApply: (value: Filters) => void;
  children: (draft: Filters, setDraft: Dispatch<SetStateAction<Filters>>) => ReactNode;
  ref?: Ref<HTMLButtonElement>;
  side?: "bottom" | "right";
  contentClassName?: string;
  /** Icon-only trigger; keep an accessible name with `triggerLabel`. */
  iconOnly?: boolean;
  triggerLabel?: string;
  triggerVariant?: ComponentProps<typeof Button>["variant"];
  triggerClassName?: string;
  /** Marks the trigger as pressed when applied filters differ from defaults. */
  triggerPressed?: boolean;
};

/** Opens a fresh draft of the active filters. Dismissal discards edits. */
export function FilterPanel<Filters>({
  title = "Filters",
  value,
  defaultValue,
  onApply,
  children,
  ref,
  side,
  contentClassName,
  iconOnly = false,
  triggerLabel,
  triggerVariant = "tonal",
  triggerClassName,
  triggerPressed = false,
}: FilterPanelProps<Filters>) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => value);
  const label = triggerLabel ?? title;

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setDraft(() => value);
          hapticFeedback("selection");
        }
        setOpen(nextOpen);
      }}
    >
      <SheetTrigger
        render={
          <Button
            ref={ref}
            variant={triggerVariant}
            size={iconOnly ? "icon" : undefined}
            aria-label={iconOnly ? label : undefined}
            aria-pressed={iconOnly ? triggerPressed : undefined}
            className={triggerClassName}
          />
        }
      >
        <Icon name="tune" />
        {iconOnly ? <span className="sr-only">{label}</span> : "Filters"}
      </SheetTrigger>
      <SheetContent
        side={side ?? (isMobile ? "bottom" : "right")}
        className={cn("max-h-dvh min-h-0", contentClassName)}
        aria-describedby={undefined}
      >
        <SheetHeader className="shrink-0">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-1 pb-4">
          {children(draft, setDraft)}
        </div>
        <SheetFooter className="shrink-0 flex-row flex-wrap items-center justify-between gap-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button
            variant="text"
            onClick={() => {
              hapticFeedback("selection");
              setDraft(() => defaultValue);
            }}
          >
            Clear all
          </Button>
          <Button
            onClick={() => {
              hapticFeedback("selection");
              onApply(draft);
              setOpen(false);
            }}
          >
            Apply filters
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
