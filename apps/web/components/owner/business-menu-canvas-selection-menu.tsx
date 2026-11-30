"use client";

import { Button } from "@workspace/ui/components/m3e/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { SetupValue } from "./owner-setup-fields";

export function BusinessMenuCanvasSelectionMenu({
  count,
  allSelected,
  canEdit,
  picking,
  blocked,
  onPick,
  onSelectAll,
  onClear,
  onEdit,
  onFit,
  onDelete,
}: {
  count: number;
  allSelected: boolean;
  canEdit: boolean;
  picking: boolean;
  blocked?: boolean;
  onPick: (enabled: boolean) => void;
  onSelectAll: () => void;
  onClear: () => void;
  onEdit: () => void;
  onFit: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant={count || picking ? "tonal" : "elevated"} />}
        disabled={blocked}
        aria-label={count ? `Selection, ${count} selected` : "Selection"}
      >
        <Icon name="checklist" aria-hidden="true" />
        {count ? (
          <>
            <SetupValue value={count} /> selected
          </>
        ) : (
          "Selection"
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Canvas selection actions">
        <DropdownMenuCheckboxItem checked={picking} onCheckedChange={onPick} closeOnClick>
          Select multiple items
        </DropdownMenuCheckboxItem>
        <DropdownMenuItem disabled={allSelected} onClick={onSelectAll}>
          Select all <DropdownMenuShortcut>Ctrl/⌘ A</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!count && !picking} onClick={onClear}>
          Clear selection <DropdownMenuShortcut>Esc</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!canEdit} onClick={onEdit}>
          Edit card
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!count} onClick={onFit}>
          Zoom to selection
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" disabled={!count} onClick={onDelete}>
          Delete selection <DropdownMenuShortcut>Del</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
