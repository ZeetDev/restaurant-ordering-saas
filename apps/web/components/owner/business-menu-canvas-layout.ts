import type { XYPosition } from "@xyflow/react";

import { canvasActionId, type ChoiceCanvas } from "@/lib/business-choice-canvas";
import type { BusinessOptionGroup } from "@/lib/business-menu-options";

type Positions = Record<string, XYPosition>;

export function canvasLayoutKey(groups: BusinessOptionGroup[]) {
  return groups.length
    ? `menu-choice-layout:v1:${JSON.stringify(groups.map(({ id }) => id).sort())}`
    : undefined;
}

export function readCanvasLayout(key: string | undefined, graph: ChoiceCanvas): Positions {
  if (!key) return {};
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    if (!value || typeof value !== "object") return {};
    const positions: Positions = Object.fromEntries(
      Object.entries(value).filter(
        ([, position]) => position && Number.isFinite(position.x) && Number.isFinite(position.y),
      ),
    );
    for (const action of graph.actions) {
      if (!action.groupId) continue;
      const id = canvasActionId(action.groupId, action.kind, action.ruleId);
      const position = positions[id];
      const conditionPosition = positions[`when:${id}`];
      if (position) positions[action.id] = position;
      if (conditionPosition && action.conditionId)
        positions[action.conditionId] = conditionPosition;
    }
    return positions;
  } catch {
    return {};
  }
}

export function saveCanvasLayout(key: string, graph: ChoiceCanvas, positions: Positions) {
  const saved: Positions = Object.fromEntries(
    Object.entries(positions).filter(([id]) => id.startsWith("group:")),
  );
  for (const action of graph.actions) {
    if (!action.groupId) continue;
    const id = canvasActionId(action.groupId, action.kind, action.ruleId);
    const position = positions[action.id];
    if (position) saved[id] = position;
    const conditionPosition = action.conditionId && positions[action.conditionId];
    if (conditionPosition) saved[`when:${id}`] = conditionPosition;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(saved));
  } catch {
    // The diagram still works when browser storage is unavailable.
  }
}
