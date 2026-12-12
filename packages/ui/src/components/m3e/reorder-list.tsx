"use client";

import { useId, useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SortableList, useSortableListItem } from "@workspace/ui/behavior/sortable-list";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

type ReorderItem = { id: string; label: string };

function ReorderRow({
  item,
  index,
  count,
  instructionsId,
  move,
}: {
  item: ReorderItem;
  index: number;
  count: number;
  instructionsId: string;
  move: (id: string, index: number) => boolean;
}) {
  const { ref, handleRef, isDragSource } = useSortableListItem(item.id, index);

  return (
    <li
      ref={ref}
      data-dragging={isDragSource || undefined}
      className="flex min-w-0 items-center gap-1 rounded-lg bg-surface-container px-1 data-dragging:bg-secondary-container"
    >
      <Button
        ref={handleRef}
        variant="ghost"
        size="icon"
        aria-label={`Drag ${item.label}`}
        aria-describedby={instructionsId}
        className="cursor-grab touch-none active:cursor-grabbing"
      >
        <Icon name="drag_indicator" />
      </Button>
      <Typography as="span" variant="B2" className="min-w-0 flex-1 wrap-anywhere">
        {item.label}
      </Typography>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Move ${item.label} up`}
        disabled={index === 0}
        focusableWhenDisabled
        onClick={() => move(item.id, index - 1)}
      >
        <Icon name="arrow_upward" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Move ${item.label} down`}
        disabled={index === count - 1}
        focusableWhenDisabled
        onClick={() => move(item.id, index + 1)}
      >
        <Icon name="arrow_downward" />
      </Button>
    </li>
  );
}

export function ReorderList<Item extends ReorderItem>({
  label,
  items,
  onReorder,
}: {
  label: string;
  items: readonly Item[];
  onReorder: (items: Item[]) => void;
}) {
  const instructionsId = useId();
  const [announcement, setAnnouncement] = useState("");

  function move(id: string, destination: number) {
    const source = items.findIndex((item) => item.id === id);
    const item = items[source];
    if (!item || destination === source || destination < 0 || destination >= items.length)
      return false;

    const next = [...items];
    next.splice(source, 1);
    next.splice(destination, 0, item);
    onReorder(next);
    hapticFeedback("selection");
    setAnnouncement(`${item.label} moved to position ${destination + 1} of ${items.length}.`);
    return true;
  }

  return (
    <>
      <Typography id={instructionsId} className="sr-only">
        Press Space to pick up, arrow keys to move, Space to drop, or Escape to cancel.
      </Typography>
      <SortableList onMove={move}>
        <ol className="grid gap-1" aria-label={label}>
          {items.map((item, index) => (
            <ReorderRow
              key={item.id}
              item={item}
              index={index}
              count={items.length}
              instructionsId={instructionsId}
              move={move}
            />
          ))}
        </ol>
      </SortableList>
      <Typography className="sr-only" role="status">
        {announcement}
      </Typography>
    </>
  );
}
