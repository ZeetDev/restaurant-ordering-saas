"use client";

import { type ReactNode, useState } from "react";

import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { useReducedMotion } from "motion/react";

import { useHaptics } from "./haptics";

export function SortableList({
  children,
  onMove,
  onDraggingChange,
}: {
  children: ReactNode;
  onMove: (id: string, index: number) => boolean | Promise<boolean>;
  onDraggingChange?: (dragging: boolean) => void;
}) {
  const { feedback } = useHaptics();
  const [generation, setGeneration] = useState(0);

  return (
    <DragDropProvider
      key={generation}
      onDragStart={() => {
        onDraggingChange?.(true);
        feedback("selection");
      }}
      onDragEnd={async ({ canceled, operation: { source, target } }) => {
        onDraggingChange?.(false);
        if (
          !canceled &&
          isSortable(source) &&
          typeof source.id === "string" &&
          source.initialIndex !== source.index
        ) {
          // dnd-kit temporarily reorders elements while dragging. Restore the
          // controlled order if the drop was outside the list or was refused.
          if (!target || !(await onMove(source.id, source.index))) {
            setGeneration((value) => value + 1);
          }
        }
      }}
    >
      {children}
    </DragDropProvider>
  );
}

export function useSortableListItem(
  id: string,
  index: number,
): Pick<ReturnType<typeof useSortable>, "ref" | "handleRef" | "isDragSource"> {
  const reducedMotion = useReducedMotion();
  return useSortable({ id, index, transition: reducedMotion ? null : undefined });
}
