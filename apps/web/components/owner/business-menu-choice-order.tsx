"use client";

import { useId, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { SortableList, useSortableListItem } from "@workspace/ui/behavior/sortable-list";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { SetupValue } from "./owner-setup-fields";

function OrderRow({
  id,
  label,
  index,
  last,
  instruction,
  onMove,
}: {
  id: string;
  label: string;
  index: number;
  last: number;
  instruction: string;
  onMove: (id: string, index: number) => void;
}) {
  const { ref, handleRef, isDragSource } = useSortableListItem(id, index);

  return (
    <li
      ref={ref}
      data-dragging={isDragSource || undefined}
      className="flex min-w-0 items-center gap-1 rounded-xl bg-surface-container px-2 py-1 data-dragging:bg-secondary-container data-dragging:text-on-secondary-container"
    >
      <Button
        ref={handleRef}
        type="button"
        variant="ghost"
        size="icon"
        className="cursor-grab touch-none active:cursor-grabbing"
        aria-label={`Drag ${label}`}
        aria-describedby={instruction}
      >
        <Icon name="drag_indicator" aria-hidden="true" />
      </Button>
      <div className="flex min-w-0 flex-1 items-baseline gap-2 text-body-medium">
        <span className="shrink-0 text-label-medium text-on-surface-variant">
          <SetupValue value={index + 1} />
        </span>
        <span className="wrap-anywhere">{label}</span>
      </div>
      <div className="flex shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Move ${label} up`}
          disabled={index === 0}
          focusableWhenDisabled
          onClick={() => onMove(id, index - 1)}
        >
          <Icon name="arrow_upward" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Move ${label} down`}
          disabled={index === last}
          focusableWhenDisabled
          onClick={() => onMove(id, index + 1)}
        >
          <Icon name="arrow_downward" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

export function useMenuChoiceReorder<Item extends { id: string }>({
  items,
  label,
  checkOrder,
  onChange,
}: {
  items: Item[];
  label: (item: Item, index: number) => string;
  checkOrder?: (items: Item[]) => string | undefined;
  onChange: (items: Item[]) => void;
}) {
  const [announcement, setAnnouncement] = useState("");
  const [error, setError] = useState("");
  const { feedback } = useHaptics();

  function move(id: string, to: number) {
    const from = items.findIndex((item) => item.id === id);
    const item = items[from];
    if (!item || to === from || to < 0 || to >= items.length) return false;

    const next = items.slice();
    next.splice(from, 1);
    next.splice(to, 0, item);
    const issue = checkOrder?.(next);
    setError(issue ?? "");
    setAnnouncement(issue ? "" : `${label(item, from)} moved to position ${to + 1}.`);
    if (issue) {
      feedback("error");
      return false;
    }
    onChange(next);
    feedback("selection");
    return true;
  }

  return { move, announcement, error };
}

export function BusinessMenuChoiceOrder<Item extends { id: string }>({
  kind,
  ...reorder
}: Parameters<typeof useMenuChoiceReorder<Item>>[0] & { kind: "groups" | "choices" }) {
  const { items, label } = reorder;
  const instruction = useId();
  const { move, announcement, error } = useMenuChoiceReorder(reorder);

  return (
    <div className="grid gap-3">
      <p className="text-body-small text-on-surface-variant">
        {kind === "groups"
          ? "Set the order guests see these groups."
          : "Set the order guests see these choices."}{" "}
        Drag a row or use the arrows.
      </p>
      <p id={instruction} className="sr-only">
        Press Space to pick up, arrow keys to move, Space to drop, or Escape to cancel.
      </p>
      {error && (
        <p className="text-body-small text-error" role="alert">
          {error}
        </p>
      )}
      <SortableList onMove={move}>
        <ol className="grid gap-1" aria-label={`Order of ${kind}`}>
          {items.map((item, index) => (
            <OrderRow
              key={item.id}
              id={item.id}
              label={label(item, index)}
              index={index}
              last={items.length - 1}
              instruction={instruction}
              onMove={move}
            />
          ))}
        </ol>
      </SortableList>
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </div>
  );
}
