"use client";

import { type ReactNode, useId } from "react";
import Image from "next/image";

import { SortableList, useSortableListItem } from "@workspace/ui/behavior/sortable-list";
import { Button } from "@workspace/ui/components/m3e/button";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import type { BusinessMenuItem } from "@/lib/business-setup";
import { manualMenuItemStatus, manualMenuStatusLabels } from "@/lib/manual-menu-list";

import { useMenuChoiceReorder } from "./business-menu-choice-order";
import { BusinessMoneyValue } from "./business-money-value";
import { SetupValue } from "./owner-setup-fields";

type RowProps = {
  item: BusinessMenuItem;
  currency: string;
  grouped: boolean;
  checked: boolean;
  onSelect: (checked: boolean) => void;
  onEdit: () => void;
  onRemove: () => void;
  rowRef?: ReturnType<typeof useSortableListItem>["ref"];
  dragging?: boolean;
  dragHandle?: ReactNode;
  moveActions?: {
    canMoveUp: boolean;
    canMoveDown: boolean;
    moveUp: () => void;
    moveDown: () => void;
  };
};

function MenuRow({
  item,
  currency,
  grouped,
  checked,
  onSelect,
  onEdit,
  onRemove,
  rowRef,
  dragging,
  dragHandle,
  moveActions,
}: RowProps) {
  const labels = [
    item.details.dietaryLabel,
    item.details.spiceLabel,
    item.details.customerLabel,
    ...item.details.tags,
  ].filter((label) => label && label !== "Not specified");
  return (
    <li
      ref={rowRef}
      data-dragging={dragging || undefined}
      data-selected={checked || undefined}
      className="flex min-w-0 items-start gap-2 px-2 py-4 data-dragging:bg-secondary-container sm:px-3 data-selected:bg-secondary-container/30"
    >
      <div className="flex shrink-0 flex-col items-center sm:flex-row">
        {dragHandle}
        <Checkbox checked={checked} aria-label={`Select ${item.name}`} onCheckedChange={onSelect} />
      </div>
      {item.details.image && (
        <Image
          unoptimized
          src={item.details.image}
          alt=""
          width={48}
          height={48}
          className="mt-1 size-12 shrink-0 rounded-lg object-cover"
        />
      )}
      <div className="min-w-0 flex-1 space-y-1">
        {!grouped && (
          <Typography variant="Caption" tone="muted" className="wrap-anywhere">
            {item.category}
          </Typography>
        )}
        <Typography variant="S2" className="wrap-anywhere text-on-surface">
          {item.name}
        </Typography>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-body-medium">
          <BusinessMoneyValue amount={item.price} currency={currency} />
          <Typography as="span" variant="Caption" tone="muted">
            {manualMenuStatusLabels[manualMenuItemStatus(item)]}
          </Typography>
        </div>
        {labels.length > 0 && (
          <Typography variant="Caption" tone="muted" className="wrap-anywhere">
            {labels.join(" · ")}
          </Typography>
        )}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Actions for ${item.name}`}
            />
          }
        >
          <Icon name="more_horiz" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onEdit}>
            <Icon name="edit" />
            Edit item
          </DropdownMenuItem>
          {moveActions && (
            <>
              <DropdownMenuItem disabled={!moveActions.canMoveUp} onClick={moveActions.moveUp}>
                <Icon name="arrow_upward" />
                Move up
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!moveActions.canMoveDown} onClick={moveActions.moveDown}>
                <Icon name="arrow_downward" />
                Move down
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onRemove}>
            <Icon name="delete" />
            Remove item
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function SortableMenuRow({
  index,
  last,
  instruction,
  onMove,
  ...props
}: RowProps & {
  index: number;
  last: number;
  instruction: string;
  onMove: (id: string, index: number) => boolean;
}) {
  const { ref, handleRef, isDragSource } = useSortableListItem(props.item.id, index);
  return (
    <MenuRow
      {...props}
      rowRef={ref}
      dragging={isDragSource}
      dragHandle={
        <Button
          ref={handleRef}
          type="button"
          size="icon"
          variant="ghost"
          className="cursor-grab touch-none active:cursor-grabbing"
          aria-label={`Reorder ${props.item.name}`}
          aria-describedby={instruction}
        >
          <Icon name="drag_indicator" />
        </Button>
      }
      moveActions={{
        canMoveUp: index > 0,
        canMoveDown: index < last,
        moveUp: () => {
          onMove(props.item.id, index - 1);
        },
        moveDown: () => {
          onMove(props.item.id, index + 1);
        },
      }}
    />
  );
}

export function ManualMenuListRows({
  category,
  items,
  checked,
  canReorder,
  currency,
  onSelect,
  onSelectionChange,
  onEdit,
  onRemove,
  onReorder,
}: {
  category?: string;
  items: BusinessMenuItem[];
  checked: ReadonlySet<string>;
  canReorder: boolean;
  currency: string;
  onSelect: (ids: string[], checked: boolean) => void;
  onSelectionChange: (id: string, checked: boolean) => void;
  onEdit: (item: BusinessMenuItem) => void;
  onRemove: (item: BusinessMenuItem) => void;
  onReorder: (ids: string[]) => void;
}) {
  const instruction = useId();
  const ids = items.map(({ id }) => id);
  const selected = ids.filter((id) => checked.has(id)).length;
  const { move, announcement } = useMenuChoiceReorder({
    items,
    label: (item) => item.name,
    onChange: (next) => onReorder(next.map(({ id }) => id)),
  });
  const sortable = canReorder && items.length > 1;
  const list = (
    <ul aria-label={category ?? "Menu items"} className="divide-y divide-outline-variant">
      {items.map((item, index) => {
        const props: RowProps = {
          item,
          currency,
          grouped: !!category,
          checked: checked.has(item.id),
          onSelect: (isChecked) => onSelectionChange(item.id, isChecked),
          onEdit: () => onEdit(item),
          onRemove: () => onRemove(item),
        };
        return sortable ? (
          <SortableMenuRow
            key={item.id}
            {...props}
            index={index}
            last={items.length - 1}
            instruction={instruction}
            onMove={move}
          />
        ) : (
          <MenuRow key={item.id} {...props} />
        );
      })}
    </ul>
  );

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-low">
      {category && (
        <div className="flex min-w-0 items-center gap-2 rounded-t-xl border-b border-outline-variant bg-surface-container px-3 py-2">
          <Checkbox
            aria-label={`Select all shown items in ${category}`}
            checked={selected === ids.length}
            indeterminate={selected > 0 && selected < ids.length}
            onCheckedChange={(next) => onSelect(ids, next)}
          />
          <Typography as="h3" variant="S2" className="min-w-0 flex-1 wrap-anywhere">
            {category}
          </Typography>
          <Typography
            as="span"
            variant="Caption"
            tone="muted"
            aria-label={`${items.length} items`}
            className="shrink-0"
          >
            <SetupValue value={items.length} />
          </Typography>
        </div>
      )}
      {sortable ? <SortableList onMove={move}>{list}</SortableList> : list}
      <Typography id={instruction} className="sr-only">
        Press Space to pick up, use the arrow keys to move, and press Space to drop. Press Escape to
        cancel.
      </Typography>
      <Typography role="status" className="sr-only">
        {announcement}
      </Typography>
    </div>
  );
}
