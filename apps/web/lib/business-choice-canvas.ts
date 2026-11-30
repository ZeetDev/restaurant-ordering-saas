import type {
  BusinessChoiceChange,
  BusinessChoiceVisibility,
  BusinessOptionGroup,
} from "./business-menu-options";

export type CanvasCondition = { id: string; when: BusinessChoiceVisibility };
export type CanvasAction = {
  id: string;
  ruleId: string;
  conditionId?: string;
  groupId?: string;
  kind: "choices" | "showGroup";
  changes: BusinessChoiceChange[];
};

export type ChoiceCanvas = { conditions: CanvasCondition[]; actions: CanvasAction[] };
export type ChoiceCanvasSelection = {
  nodeIds: ReadonlySet<string>;
  edgeIds: ReadonlySet<string>;
};

export const canvasGroupId = (id: string) => `group:${encodeURIComponent(JSON.stringify(id))}`;
export const canvasAnswerHandle = (id: string) =>
  `answer:${encodeURIComponent(JSON.stringify(id))}`;
export const canvasAnswerLinkId = (groupId: string, choiceId: string, conditionId: string) =>
  encodeURIComponent(JSON.stringify([groupId, choiceId, conditionId]));
export const canvasActionLinkId = (actionId: string) => `to:${actionId}`;

export function removeChoiceCanvasSelection(
  groups: BusinessOptionGroup[],
  graph: ChoiceCanvas,
  { nodeIds, edgeIds }: ChoiceCanvasSelection,
) {
  const removedGroups = new Set(
    groups.filter(({ id }) => nodeIds.has(canvasGroupId(id))).map(({ id }) => id),
  );
  const remainingGroups = groups.filter(({ id }) => !removedGroups.has(id));
  const dependent = remainingGroups.find(
    ({ follows }) => follows && removedGroups.has(follows.groupId),
  );
  if (dependent) {
    const label = dependent.name.trim() || "An unnamed choice group";
    return {
      issue: `“${label}” follows a selected group. Select it too or change which group it follows.`,
    };
  }

  const conditions = graph.conditions
    .filter(({ id }) => !nodeIds.has(id))
    .map((condition) => ({
      ...condition,
      when: {
        ...condition.when,
        conditions: condition.when.conditions.filter(
          ({ groupId, choiceId }) =>
            !edgeIds.has(canvasAnswerLinkId(groupId, choiceId, condition.id)),
        ),
      },
    }));
  if (
    conditions.some(({ when }) => when.conditions.some(({ groupId }) => removedGroups.has(groupId)))
  ) {
    return {
      issue:
        "Select the conditions that use choices from these groups, or disconnect those choices first.",
    };
  }

  const actions = graph.actions
    .filter(({ id }) => !nodeIds.has(id))
    .map((action) => ({
      ...action,
      conditionId:
        edgeIds.has(canvasActionLinkId(action.id)) ||
        (action.conditionId && nodeIds.has(action.conditionId))
          ? undefined
          : action.conditionId,
      ...(action.groupId && removedGroups.has(action.groupId)
        ? { groupId: undefined, changes: [] }
        : {}),
    }));

  return { groups: remainingGroups, graph: { conditions, actions } };
}

export function canvasActionId(groupId: string, kind: CanvasAction["kind"], ruleId: string) {
  const key = kind === "showGroup" ? [groupId] : [groupId, ruleId];
  return `${kind}:${encodeURIComponent(JSON.stringify(key))}`;
}

const conditionKey = ({ match, conditions }: BusinessChoiceVisibility) => [
  match,
  conditions.map(({ groupId, choiceId, operator }) => [groupId, choiceId, operator]),
];

export function choiceCanvasSourceKey(groups: BusinessOptionGroup[]) {
  return JSON.stringify(
    groups.map(({ id, choices, visibility, choiceRules }) => [
      id,
      choices.map((choice) => choice.id),
      visibility && conditionKey(visibility),
      choiceRules?.map(({ id, when, changes }) => [
        id,
        conditionKey(when),
        changes.map(({ choiceId, visible, price }) => [choiceId, visible, price]),
      ]),
    ]),
  );
}

export function readChoiceCanvas(groups: BusinessOptionGroup[]): ChoiceCanvas {
  const conditions = new Map<string, CanvasCondition>();
  const actions: CanvasAction[] = [];
  for (const group of groups) {
    const append = (
      ruleId: string,
      when: BusinessChoiceVisibility,
      kind: CanvasAction["kind"],
      changes: BusinessChoiceChange[],
    ) => {
      const key = JSON.stringify(conditionKey(when));
      const actionId = canvasActionId(group.id, kind, ruleId);
      const condition = conditions.get(key) ?? { id: `when:${actionId}`, when };
      conditions.set(key, condition);
      actions.push({
        id: actionId,
        ruleId,
        groupId: group.id,
        conditionId: condition.id,
        kind,
        changes,
      });
    };
    if (group.visibility) append("visibility", group.visibility, "showGroup", []);
    for (const rule of group.choiceRules ?? []) append(rule.id, rule.when, "choices", rule.changes);
  }
  return { conditions: Array.from(conditions.values()), actions };
}

export function choiceCanvasTargetIssue(
  groups: BusinessOptionGroup[],
  when: BusinessChoiceVisibility,
  targetId: string,
) {
  const targetIndex = groups.findIndex((group) => group.id === targetId);
  if (targetIndex < 0 || groups[targetIndex]?.priceMode === "replace")
    return "Choose a group that adds to the item price.";
  for (const input of when.conditions) {
    const index = groups.findIndex((group) => group.id === input.groupId);
    if (index < 0 || !groups[index]?.choices.some((choice) => choice.id === input.choiceId))
      return "Connect a choice that’s still in the group.";
    if (index >= targetIndex) return "Use choices from a group guests see earlier.";
  }
}

export function compileChoiceCanvas(
  groups: BusinessOptionGroup[],
  canvas: ChoiceCanvas,
  maxRules: number,
) {
  const next = groups.map((group): BusinessOptionGroup => ({
    ...group,
    choiceRules: undefined,
    visibility: undefined,
  }));
  const issueByNode = new Map<string, string>();
  for (const condition of canvas.conditions) {
    if (!condition.when.conditions.length)
      issueByNode.set(condition.id, "Add a choice to this condition.");
    else if (!canvas.actions.some((action) => action.conditionId === condition.id))
      issueByNode.set(condition.id, "Connect this condition to an action.");
  }
  for (const action of canvas.actions) {
    const group = next.find(({ id }) => id === action.groupId);
    const condition = canvas.conditions.find(({ id }) => id === action.conditionId);
    if (!condition) {
      issueByNode.set(action.id, "Connect a condition to this action.");
      continue;
    }
    if (!group) {
      issueByNode.set(action.id, "Choose the choice group this action changes.");
      continue;
    }
    if (!condition.when.conditions.length) continue;
    const targetIssue = choiceCanvasTargetIssue(groups, condition.when, group.id);
    if (targetIssue) {
      issueByNode.set(action.id, targetIssue);
      continue;
    }
    if (action.kind === "showGroup") {
      if (group.visibility)
        issueByNode.set(action.id, "Combine these conditions in one Show group action.");
      else group.visibility = condition.when;
      continue;
    }
    if (
      !action.changes.length ||
      action.changes.some(
        (change) =>
          !group.choices.some((choice) => choice.id === change.choiceId) ||
          (change.price === undefined && change.visible === undefined),
      )
    ) {
      issueByNode.set(action.id, "Choose what to show, hide, or charge for.");
      continue;
    }
    if ((group.choiceRules?.length ?? 0) >= maxRules) {
      issueByNode.set(
        action.id,
        "This group has too many rules. Remove one before adding another.",
      );
      continue;
    }
    group.choiceRules = [
      ...(group.choiceRules ?? []),
      {
        id: action.ruleId,
        when: condition.when,
        changes: action.changes,
      },
    ];
  }
  return { groups: next, issueByNode };
}
