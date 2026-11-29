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

export const canvasGroupId = (id: string) => `group:${encodeURIComponent(JSON.stringify(id))}`;
export const canvasAnswerHandle = (id: string) =>
  `answer:${encodeURIComponent(JSON.stringify(id))}`;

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
      return "Connect an available answer.";
    if (index >= targetIndex)
      return "A condition must use answers from groups that guests see earlier.";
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
      issueByNode.set(condition.id, "Connect an answer to this condition.");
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
      issueByNode.set(action.id, "Choose the group to change.");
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
      issueByNode.set(action.id, "Choose what this action changes.");
      continue;
    }
    if ((group.choiceRules?.length ?? 0) >= maxRules) {
      issueByNode.set(action.id, "This group has reached its rule limit.");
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
