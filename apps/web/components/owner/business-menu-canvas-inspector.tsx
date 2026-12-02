"use client";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  type CanvasAction,
  type CanvasCondition,
  choiceCanvasTargetIssue,
} from "@/lib/business-choice-canvas";
import {
  type BusinessOptionGroup,
  describeBusinessChoiceConditions,
} from "@/lib/business-menu-options";

import { AuthField, fieldDescription } from "@/components/auth/auth-field";

import { BusinessMenuActionChanges } from "./business-menu-choice-rules";
import { groupName } from "./business-menu-group-fields";
import { BusinessMenuConditions } from "./business-menu-visibility";
import { SetupValue } from "./owner-setup-fields";

function StepSelect({
  id,
  label,
  value,
  items,
  onChange,
  hint,
  placeholder,
  icon,
}: {
  id: string;
  label: string;
  value: string | null;
  items: { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  icon: string;
}) {
  const { feedback } = useHaptics();
  return (
    <AuthField id={id} label={label} hint={hint}>
      <Select
        value={value}
        items={items}
        onValueChange={(next) => {
          if (next === null || next === value) return;
          onChange(next);
          feedback("selection");
        }}
      >
        <SelectTrigger
          id={id}
          leadingIcon={<Icon name={icon} fill={false} />}
          className="w-full"
          aria-describedby={fieldDescription(id, undefined, !!hint)}
        >
          <SelectValue className="min-w-0" placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} disabled={item.disabled}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </AuthField>
  );
}

export function CanvasConditionFields({
  condition,
  groups,
  actions,
  onChange,
  onAddAction,
  onRemove,
  canAddAction,
}: {
  condition: CanvasCondition;
  groups: BusinessOptionGroup[];
  actions: CanvasAction[];
  onChange: (condition: CanvasCondition) => void;
  onAddAction: () => void;
  onRemove: () => void;
  canAddAction: boolean;
}) {
  const targetIndex = groups.findIndex((group) =>
    actions.some((action) => action.conditionId === condition.id && action.groupId === group.id),
  );
  const earlierGroups = targetIndex < 0 ? groups : groups.slice(0, targetIndex);
  return (
    <>
      <BusinessMenuConditions
        earlierGroups={earlierGroups}
        visibility={condition.when}
        prefix="canvas-condition"
        canvas
        onChange={(when) => when && onChange({ ...condition, when })}
      />
      {!earlierGroups.some((group) => group.choices.length) && (
        <Typography variant="Caption" tone="muted">
          Add a choice to a group guests see earlier.
        </Typography>
      )}
      <Button
        type="button"
        variant="tonal"
        className="justify-self-start"
        disabled={!canAddAction}
        onClick={onAddAction}
      >
        <Icon name="add" aria-hidden="true" /> Add action
      </Button>
      <Button type="button" variant="text" className="justify-self-start" onClick={onRemove}>
        <Icon name="delete" aria-hidden="true" /> Delete condition
      </Button>
    </>
  );
}

export function CanvasActionFields({
  action,
  conditions,
  groups,
  actions,
  onChange,
  onMove,
  onRemove,
  currency,
  errors,
}: {
  action: CanvasAction;
  conditions: CanvasCondition[];
  groups: BusinessOptionGroup[];
  actions: CanvasAction[];
  onChange: (action: CanvasAction) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  currency: string;
  errors: Record<string, string>;
}) {
  const condition = conditions.find(({ id }) => id === action.conditionId);
  const groupIndex = groups.findIndex(({ id }) => id === action.groupId);
  const group = groups[groupIndex];
  const ruleIndex = group?.choiceRules?.findIndex(({ id }) => id === action.ruleId) ?? -1;
  const groupActions = actions.filter(
    (entry) => entry.groupId === group?.id && entry.kind === "choices",
  );
  const order = groupActions.indexOf(action);
  const canShowGroup = !actions.some(
    (entry) => entry.id !== action.id && entry.groupId === group?.id && entry.kind === "showGroup",
  );
  const groupOptions = groups.flatMap((entry, index) =>
    entry.priceMode === "replace"
      ? []
      : [
          {
            value: entry.id,
            label: groupName(entry, index),
            disabled:
              entry !== group &&
              (!!(condition && choiceCanvasTargetIssue(groups, condition.when, entry.id)) ||
                (action.kind === "showGroup" &&
                  actions.some(
                    (other) => other.groupId === entry.id && other.kind === "showGroup",
                  ))),
          },
        ],
  );
  const conditionOptions = conditions.map((entry, index) => ({
    value: entry.id,
    label: describeBusinessChoiceConditions(entry.when, groups) || `Condition ${index + 1}`,
    disabled:
      entry !== condition && !!(group && choiceCanvasTargetIssue(groups, entry.when, group.id)),
  }));

  return (
    <>
      <StepSelect
        id="canvas-action-when"
        icon="link"
        label="When should this happen?"
        placeholder="Choose a condition"
        value={action.conditionId ?? null}
        items={conditionOptions}
        onChange={(conditionId) => onChange({ ...action, conditionId })}
        hint={conditions.length ? undefined : "Add a condition first."}
      />
      <StepSelect
        id="canvas-action-group"
        icon="list"
        label="Which choice group changes?"
        placeholder="Choose a group"
        value={action.groupId ?? null}
        items={groupOptions}
        onChange={(groupId) => {
          if (groupId !== action.groupId) onChange({ ...action, groupId, changes: [] });
        }}
        hint={
          groupOptions.some((entry) => !entry.disabled)
            ? undefined
            : "Choose a later group that adds to the item price."
        }
      />
      {group && (
        <>
          <StepSelect
            id="canvas-action-kind"
            icon="tune"
            label="What should change?"
            value={action.kind}
            items={[
              { value: "choices", label: "Change choices or prices" },
              {
                value: "showGroup",
                label: "Show group when the condition matches",
                disabled: !canShowGroup,
              },
            ]}
            onChange={(kind) => {
              if (kind === "choices" || kind === "showGroup") onChange({ ...action, kind });
            }}
          />
          {action.kind === "choices" && (
            <BusinessMenuActionChanges
              group={group}
              changes={action.changes}
              currency={currency}
              field={`group-${groupIndex}-rule-${ruleIndex}`}
              errors={errors}
              onChange={(changes) => onChange({ ...action, changes })}
            />
          )}
        </>
      )}
      {order >= 0 && groupActions.length > 1 && (
        <div className="grid gap-2 border-t border-outline-variant pt-3">
          <div>
            <Typography variant="S3" className="text-on-surface">
              Action <SetupValue value={order + 1} /> of <SetupValue value={groupActions.length} />
            </Typography>
            <Typography variant="Caption" tone="muted">
              If actions change the same choice, the later change applies.
            </Typography>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outlined"
              disabled={order === 0}
              onClick={() => onMove(-1)}
            >
              <Icon name="arrow_upward" aria-hidden="true" /> Move earlier
            </Button>
            <Button
              type="button"
              variant="outlined"
              disabled={order === groupActions.length - 1}
              onClick={() => onMove(1)}
            >
              <Icon name="arrow_downward" aria-hidden="true" /> Move later
            </Button>
          </div>
        </div>
      )}
      <Button type="button" variant="text" className="justify-self-start" onClick={onRemove}>
        <Icon name="delete" aria-hidden="true" /> Delete action
      </Button>
    </>
  );
}
