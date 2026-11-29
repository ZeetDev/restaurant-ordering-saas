"use client";

import { type CSSProperties, useId, useState, useSyncExternalStore } from "react";

import { useSortable } from "@dnd-kit/react/sortable";

import { useHaptics } from "../../behavior/haptics";
import { type MultiSelectOption } from "../../lib/multi-select";
import { type TagColor, tagColorNames, tagColorTones } from "../../lib/multi-select-colors";

import { Badge } from "./badge";
import { Button } from "./button";
import { ComboboxItem, ComboboxRow } from "./combobox";
import { Icon } from "./icon";
import { Input } from "./input";
import { Label } from "./label";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover";
import { RadioGroup, RadioGroupItem } from "./radio-group";

export function tagColorProps(color: TagColor = "default") {
  if (color === "default") return {};
  const tone = tagColorTones[color];
  return {
    "data-tag-color": color,
    className: "bg-(--tag-bg) text-(--tag-fg) dark:bg-(--tag-dark-bg) dark:text-(--tag-dark-fg)",
    style: {
      "--tag-bg": tone.light,
      "--tag-fg": tone.onLight,
      "--tag-dark-bg": tone.dark,
      "--tag-dark-fg": tone.onDark,
    } as CSSProperties,
  };
}

const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeReduced(callback: () => void) {
  const media = window.matchMedia(reducedQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function MultiSelectOptionRow({
  item,
  index,
  color,
  locked,
  sortingDisabled,
  limitDisabled,
  maxLength,
  onRename,
  onDelete,
  onColor,
  onMenuOpen,
}: {
  item: MultiSelectOption;
  index: number;
  color: TagColor;
  locked: boolean;
  sortingDisabled: boolean;
  limitDisabled: boolean;
  maxLength: number;
  onRename: (label: string) => string | undefined;
  onDelete: () => void;
  onColor: (color: TagColor) => void;
  onMenuOpen: (open: boolean) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [name, setName] = useState(item.label);
  const [error, setError] = useState("");
  const id = useId();
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => true,
  );
  const { ref, handleRef, isDragging } = useSortable({
    id: item.label,
    index,
    disabled: locked || sortingDisabled || !!item.create || menuOpen,
    transition: reduced ? null : undefined,
  });
  const { feedback } = useHaptics();
  function open(next: boolean) {
    setMenuOpen(next);
    onMenuOpen(next);
    if (next) {
      setName(item.label);
      setError("");
      feedback("selection");
    }
  }
  return (
    <ComboboxRow ref={ref} data-dragging={isDragging || undefined}>
      {!item.create && !locked && (
        <div role="gridcell" onKeyDown={(event) => event.stopPropagation()}>
          <Button
            ref={handleRef}
            type="button"
            variant="ghost"
            size="icon"
            disabled={sortingDisabled}
            style={{ touchAction: "none" }}
            aria-label={`Reorder ${item.label}`}
            aria-describedby={`${id}-drag-help`}
            title="Drag to reorder"
          >
            <Icon name="drag_indicator" fill={false} />
          </Button>
          <span id={`${id}-drag-help`} className="sr-only">
            Press Space to pick up, use arrow keys to move, Space to drop or Escape to cancel. Clear
            search to reorder.
          </span>
        </div>
      )}
      <ComboboxItem value={item} disabled={limitDisabled} className="min-w-0 flex-1">
        {item.create ? (
          `Create “${item.label}”`
        ) : (
          <Badge variant="secondary" {...tagColorProps(color)}>
            {item.label}
          </Badge>
        )}
      </ComboboxItem>
      {!item.create && !locked && (
        <div role="gridcell" onKeyDown={(event) => event.stopPropagation()}>
          <Popover open={menuOpen && !locked} onOpenChange={open}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${item.label}`}
                  title="Tag options"
                />
              }
            >
              <Icon name="more_horiz" fill={false} />
            </PopoverTrigger>
            <PopoverContent
              side="right"
              align="start"
              className="max-h-(--available-height) overflow-y-auto"
              onKeyDown={(event) => event.stopPropagation()}
            >
              <PopoverTitle>Tag options</PopoverTitle>
              <div className="grid gap-2">
                <Label htmlFor={`${id}-name`}>Tag name</Label>
                <Input
                  id={`${id}-name`}
                  value={name}
                  maxLength={maxLength}
                  aria-invalid={!!error}
                  aria-describedby={error ? `${id}-error` : undefined}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      const message = onRename(name);
                      setError(message ?? "");
                      if (!message) open(false);
                    }
                  }}
                />
                {error && (
                  <p id={`${id}-error`} role="alert" className="text-body-small text-error">
                    {error}
                  </p>
                )}
                <Button
                  type="button"
                  variant="text"
                  onClick={() => {
                    const message = onRename(name);
                    setError(message ?? "");
                    if (!message) open(false);
                  }}
                >
                  Save name
                </Button>
              </div>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  open(false);
                  onDelete();
                }}
              >
                {" "}
                <Icon name="delete" fill={false} />
                Delete tag
              </Button>
              <p className="text-title-small">Colors</p>
              <RadioGroup
                value={color}
                aria-label="Tag color"
                onValueChange={(value) => {
                  onColor(value as TagColor);
                  feedback("selection");
                }}
              >
                {tagColorNames.map((entry) => (
                  <div key={entry} className="flex items-center gap-3">
                    <RadioGroupItem id={`${id}-${entry}`} value={entry} />
                    <Label htmlFor={`${id}-${entry}`}>
                      <Badge variant="secondary" {...tagColorProps(entry)}>
                        {entry[0]!.toUpperCase() + entry.slice(1)}
                      </Badge>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </PopoverContent>
          </Popover>
        </div>
      )}
    </ComboboxRow>
  );
}
