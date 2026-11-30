import { z } from "zod";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { currencyDigits, parseBusinessPrice } from "./business-money.ts";

const id = z.string().min(1).max(100);
const price = z.string().max(16);
const choiceSchema = z
  .object({
    id,
    label: z.string().max(60),
    price,
    description: z.string().max(80).optional(),
  })
  .strict();
const ruleSchema = z
  .object({
    choiceId: id,
    enabled: z.boolean(),
    overrides: z.array(z.object({ choiceId: id, price: price.nullable() }).strict()).max(12),
  })
  .strict();
const visibilitySchema = z
  .object({
    match: z.enum(["all", "any"]),
    conditions: z
      .array(
        z
          .object({
            groupId: id,
            choiceId: id,
            operator: z.enum(["selected", "notSelected"]),
          })
          .strict(),
      )
      .max(12),
  })
  .strict();
const choiceChangeSchema = z
  .object({ choiceId: id, visible: z.boolean().optional(), price: price.optional() })
  .strict();
const choiceRuleSchema = z
  .object({ id, when: visibilitySchema, changes: z.array(choiceChangeSchema).max(12) })
  .strict();

export const maxBusinessChoiceRules = 24;
export const maxBusinessOptionGroups = 8;
const maxChoiceGroupNameLength = 60;

export const businessOptionGroupsSchema = z
  .array(
    z
      .object({
        id,
        name: z.string().max(maxChoiceGroupNameLength),
        required: z.boolean(),
        multiple: z.boolean(),
        choices: z.array(choiceSchema).max(12),
        min: z.number().int().min(1).max(12).optional(),
        max: z.number().int().min(1).max(12).optional(),
        priceMode: z.literal("replace").optional(),
        defaultChoiceId: id.optional(),
        visibility: visibilitySchema.optional(),
        choiceRules: z.array(choiceRuleSchema).max(maxBusinessChoiceRules).optional(),
        follows: z
          .object({ groupId: id, rules: z.array(ruleSchema).max(12) })
          .strict()
          .optional(),
      })
      .strict(),
  )
  .max(maxBusinessOptionGroups);

export type BusinessOptionGroup = z.infer<typeof businessOptionGroupsSchema>[number];
export type BusinessOptionChoice = BusinessOptionGroup["choices"][number];

export function duplicateBusinessChoiceGroup(
  source: BusinessOptionGroup,
  groups: BusinessOptionGroup[],
): BusinessOptionGroup | undefined {
  if (source.priceMode === "replace" || groups.length >= maxBusinessOptionGroups) return;

  const baseName = source.name.trim() || "Choice group";
  const existingNames = new Set(groups.map(({ name }) => name.trim().toLowerCase()));
  let copy = 1;
  let name: string;
  do {
    const suffix = copy === 1 ? " (copy)" : ` (copy ${copy})`;
    name = `${baseName.slice(0, maxChoiceGroupNameLength - suffix.length).trimEnd()}${suffix}`;
    copy++;
  } while (existingNames.has(name.toLowerCase()));

  const choices = source.choices.map((choice) => ({ ...choice, id: crypto.randomUUID() }));
  const defaultIndex = source.choices.findIndex(({ id }) => id === source.defaultChoiceId);
  return {
    id: crypto.randomUUID(),
    name,
    choices,
    required: source.required,
    multiple: source.multiple,
    min: source.min,
    max: source.max,
    defaultChoiceId: choices[defaultIndex]?.id,
  };
}

export type BusinessFollowUpRule = NonNullable<BusinessOptionGroup["follows"]>["rules"][number];
export type BusinessChoiceVisibility = NonNullable<BusinessOptionGroup["visibility"]>;
export type BusinessChoiceRule = z.infer<typeof choiceRuleSchema>;
export type BusinessChoiceChange = z.infer<typeof choiceChangeSchema>;
export type BusinessOptionSelections = Record<string, string[]>;
export type BusinessChoiceAnswer = Pick<
  BusinessChoiceVisibility["conditions"][number],
  "groupId" | "choiceId"
>;

function isAnswerRule(rule: BusinessChoiceRule, answer: BusinessChoiceAnswer) {
  const [condition] = rule.when.conditions;
  return (
    rule.when.conditions.length === 1 &&
    condition?.operator === "selected" &&
    condition.groupId === answer.groupId &&
    condition.choiceId === answer.choiceId
  );
}

export function businessAnswerChanges(group: BusinessOptionGroup, answer: BusinessChoiceAnswer) {
  return mergeBusinessChoiceChanges(
    (group.choiceRules ?? []).filter((rule) => isAnswerRule(rule, answer)),
  ).changes;
}

export function updateBusinessAnswerChanges<Field extends "price" | "visible">(
  group: BusinessOptionGroup,
  answer: BusinessChoiceAnswer,
  choiceIds: string[],
  field: Field,
  value: BusinessChoiceChange[Field],
): BusinessOptionGroup {
  const rules = group.choiceRules ?? [];
  const matching = rules.filter((rule) => isAnswerRule(rule, answer));
  const targets = new Map(choiceIds.map((choiceId) => [choiceId, matching[0]]));
  for (const rule of matching) {
    for (const change of rule.changes) {
      if (targets.has(change.choiceId) && change[field] !== undefined)
        targets.set(change.choiceId, rule);
    }
  }
  const next = rules.flatMap((rule) => {
    if (!matching.includes(rule)) return [rule];
    const changes = rule.changes.map((change) => {
      if (!targets.has(change.choiceId)) return change;
      return { ...change, [field]: targets.get(change.choiceId) === rule ? value : undefined };
    });
    for (const [choiceId, target] of targets) {
      if (target === rule && !changes.some((change) => change.choiceId === choiceId)) {
        changes.push({ choiceId, [field]: value });
      }
    }
    const remaining = changes.filter(
      (change) => change.price !== undefined || change.visible !== undefined,
    );
    return remaining.length ? [{ ...rule, changes: remaining }] : [];
  });
  if (
    !matching.length &&
    value !== undefined &&
    choiceIds.length &&
    rules.length < maxBusinessChoiceRules
  ) {
    next.unshift({
      id: crypto.randomUUID(),
      when: { match: "all", conditions: [{ ...answer, operator: "selected" }] },
      changes: choiceIds.map((choiceId) => ({ choiceId, [field]: value })),
    });
  }
  return { ...group, choiceRules: next.length ? next : undefined };
}

export function describeBusinessChoiceConditions(
  when: BusinessChoiceVisibility,
  groups: BusinessOptionGroup[],
) {
  return when.conditions
    .map((condition) => {
      const group = groups.find(({ id }) => id === condition.groupId);
      const choice = group?.choices.find(({ id }) => id === condition.choiceId);
      const label = choice?.label.trim() || "An unnamed choice";
      const name = group?.name.trim() || "an earlier group";
      return condition.operator === "notSelected"
        ? `${label} is left unselected in ${name}`
        : `${label} is selected in ${name}`;
    })
    .join(when.match === "all" ? " and " : " or ");
}

export function businessOptionDependencies(group: BusinessOptionGroup) {
  return new Set([
    ...(group.follows ? [group.follows.groupId] : []),
    ...(group.visibility?.conditions.map(({ groupId }) => groupId) ?? []),
    ...(group.choiceRules?.flatMap(({ when }) => when.conditions.map(({ groupId }) => groupId)) ??
      []),
  ]);
}

export function businessOptionGroupOrderIssue(groups: BusinessOptionGroup[]) {
  const positions = new Map(groups.map((group, index) => [group.id, index]));
  for (const [index, group] of groups.entries()) {
    for (const groupId of businessOptionDependencies(group)) {
      const parent = positions.get(groupId);
      if (parent === undefined || parent < index) continue;
      const parentName = groups[parent]?.name.trim() || "its earlier group";
      return `Keep “${group.name.trim() || "This group"}” after ${parentName}. It depends on choices from that group.`;
    }
  }
}

export function businessStartingPrice(groups: BusinessOptionGroup[], currency: string) {
  const variants = groups.find((group) => group.priceMode === "replace");
  if (!variants?.choices.length) return null;
  const prices = variants.choices.map((choice) => parseBusinessPrice(choice.price, currency));
  if (!prices.every((price) => price !== null)) return null;
  const digits = currencyDigits(currency);
  return (Math.min(...prices) / 10 ** digits).toFixed(digits);
}

export function businessOptionLimits(group: BusinessOptionGroup) {
  return {
    min: group.required ? (group.multiple ? (group.min ?? 1) : 1) : 0,
    max: group.multiple ? (group.max ?? group.choices.length) : 1,
  };
}

function choicesForRule(
  group: BusinessOptionGroup,
  rule?: BusinessFollowUpRule,
  changes?: Map<string, BusinessChoiceChange>,
) {
  return group.choices.flatMap((choice) => {
    const override = rule?.overrides.find((entry) => entry.choiceId === choice.id);
    const change = changes?.get(choice.id);
    if (!(change?.visible ?? override?.price !== null)) return [];
    const amount = change?.price ?? override?.price;
    return amount === undefined || amount === null ? [choice] : [{ ...choice, price: amount }];
  });
}

function choiceConditionsIssue(when: BusinessChoiceVisibility, earlier: BusinessOptionGroup[]) {
  if (!when.conditions.length) return "Add at least one condition.";
  const used = new Set<string>();
  for (const condition of when.conditions) {
    const source = earlier.find((entry) => entry.id === condition.groupId);
    if (
      !source?.choices.some((choice) => choice.id === condition.choiceId) ||
      used.has(condition.choiceId)
    )
      return "Each condition needs a different choice from an earlier group.";
    used.add(condition.choiceId);
  }
}

export function validateBusinessOptionGroups(groups: BusinessOptionGroup[], currency: string) {
  const errors: Record<string, string> = {};
  const names = new Set<string>();
  const ids = new Set<string>();
  let hasPriceGroup = false;
  groups.forEach((group, index) => {
    const key = `group-${index}`;
    const name = group.name.trim().toLowerCase();
    if (!name) errors[`${key}-name`] = "Enter a choice group name.";
    else if (names.has(name)) errors[`${key}-name`] = "Give each choice group a different name.";
    names.add(name);
    if (ids.has(group.id)) errors[`${key}-name`] = "This group identity is repeated.";
    ids.add(group.id);
    if (!group.choices.length)
      errors[`${key}-name`] = "Add at least one choice or remove this group.";

    const { min, max } = businessOptionLimits(group);
    if (min > max || min > group.choices.length)
      errors[`${key}-limits`] =
        "Set the minimum at or below the maximum and the number of choices.";
    if (
      (!group.multiple && (group.min !== undefined || group.max !== undefined)) ||
      (!group.required && group.min !== undefined)
    )
      errors[`${key}-limits`] = "Review how guests choose before setting these limits.";
    if (group.priceMode === "replace") {
      if (
        hasPriceGroup ||
        group.multiple ||
        !group.required ||
        group.follows ||
        group.visibility ||
        group.choiceRules?.length
      )
        errors[`${key}-priceMode`] =
          "Only one group can set the item price. It must always appear and require exactly one choice.";
      hasPriceGroup = true;
    }
    const choiceIds = new Set(group.choices.map((choice) => choice.id));
    if (group.defaultChoiceId && !choiceIds.has(group.defaultChoiceId))
      errors[`${key}-default`] = "Choose a default from this group.";

    const labels = new Set<string>();
    group.choices.forEach((choice, choiceIndex) => {
      const field = `${key}-choice-${choiceIndex}`;
      const label = choice.label.trim().toLowerCase();
      if (!label) errors[`${field}-label`] = "Enter a choice name.";
      else if (labels.has(label)) errors[`${field}-label`] = "Give each choice a unique name.";
      labels.add(label);
      if (ids.has(choice.id)) errors[`${field}-label`] = "This choice identity is repeated.";
      ids.add(choice.id);
      if (parseBusinessPrice(choice.price, currency, group.priceMode !== "replace") === null)
        errors[`${field}-price`] =
          group.priceMode === "replace"
            ? `Enter a positive item price in ${currency}.`
            : `Enter zero or a valid price in ${currency}.`;
    });

    const earlier = groups.slice(0, index);
    if (group.visibility) {
      const issue = choiceConditionsIssue(group.visibility, earlier);
      if (issue) errors[`${key}-visibility`] = issue;
    }
    const ruleIds = new Set<string>();
    group.choiceRules?.forEach((rule, ruleIndex) => {
      const ruleField = `${key}-rule-${ruleIndex}`;
      if (ruleIds.has(rule.id)) errors[ruleField] = "This rule identity is repeated.";
      ruleIds.add(rule.id);
      const issue = choiceConditionsIssue(rule.when, earlier);
      if (issue) errors[`${ruleField}-when`] = issue;
      if (!rule.changes.length) errors[ruleField] = "Choose what this action changes.";
      const targets = new Set<string>();
      rule.changes.forEach((change, changeIndex) => {
        const changeField = `${ruleField}-change-${changeIndex}`;
        if (!choiceIds.has(change.choiceId) || targets.has(change.choiceId))
          errors[ruleField] = "Choose a different target for each change in this rule.";
        targets.add(change.choiceId);
        if (change.visible === undefined && change.price === undefined)
          errors[`${changeField}-visibility`] =
            "Show or hide the choice, or enter an extra charge.";
        if (change.price !== undefined && parseBusinessPrice(change.price, currency, true) === null)
          errors[`${changeField}-price`] = `Enter zero or a valid price in ${currency}.`;
      });
    });
    if (!group.follows) return;
    const parent = earlier.find((entry) => entry.id === group.follows?.groupId);
    const followKey = `${key}-follows`;
    if (!parent || parent.multiple) {
      errors[followKey] = "Choose an earlier group that lets guests pick one option.";
      return;
    }
    if (!group.follows.rules.some((rule) => rule.enabled))
      errors[followKey] =
        "Show the group for at least one earlier choice, or set it to always show.";
    const branches = new Set<string>();
    for (const rule of group.follows.rules) {
      const branch = parent.choices.find((choice) => choice.id === rule.choiceId);
      if (!branch || branches.has(rule.choiceId)) {
        errors[followKey] = "Each rule needs a different choice from the earlier group.";
        continue;
      }
      branches.add(rule.choiceId);
      const overridden = new Set<string>();
      for (const option of rule.overrides) {
        if (!choiceIds.has(option.choiceId) || overridden.has(option.choiceId))
          errors[followKey] = "A follow-up rule refers to a missing or repeated choice.";
        overridden.add(option.choiceId);
        if (option.price !== null && parseBusinessPrice(option.price, currency, true) === null)
          errors[followKey] =
            `Enter valid ${currency} prices for ${branch.label || "the earlier choice"}.`;
      }
      if (rule.enabled && choicesForRule(group, rule).length < Math.max(1, min))
        errors[followKey] =
          `Make at least ${Math.max(1, min)} choice(s) available for ${branch.label || "this rule"}.`;
    }
  });
  return errors;
}

export function matchesVisibility(
  visibility: BusinessChoiceVisibility,
  selections: BusinessOptionSelections,
) {
  const evaluate = ({
    groupId,
    choiceId,
    operator,
  }: BusinessChoiceVisibility["conditions"][number]) => {
    const selected = selections[groupId];
    if (!selected) return false;
    const includes = selected.includes(choiceId);
    return operator === "selected" ? includes : !includes;
  };
  if (!visibility.conditions.length) return false;
  return visibility.match === "all"
    ? visibility.conditions.every(evaluate)
    : visibility.conditions.some(evaluate);
}

function mergeBusinessChoiceChanges(rules: BusinessChoiceRule[]) {
  const changes = new Map<string, BusinessChoiceChange>();
  const priceRules = new Map<string, BusinessChoiceVisibility>();
  for (const rule of rules) {
    for (const change of rule.changes) {
      const result = changes.get(change.choiceId) ?? { choiceId: change.choiceId };
      if (change.visible !== undefined) result.visible = change.visible;
      if (change.price !== undefined) {
        result.price = change.price;
        priceRules.set(change.choiceId, rule.when);
      }
      changes.set(change.choiceId, result);
    }
  }
  return { changes, priceRules };
}

/** The same selection and minor-unit pricing rules apply to any group names. */
export function resolveBusinessMenuOptions(
  groups: BusinessOptionGroup[],
  selection: BusinessOptionSelections,
  basePrice: string,
  currency: string,
) {
  const selections: BusinessOptionSelections = Object.create(null);
  let baseMinor = parseBusinessPrice(basePrice, currency, true);
  let extraMinor = 0;
  let priceValid = true;
  const visible = groups.flatMap((group) => {
    if (group.visibility && !matchesVisibility(group.visibility, selections)) return [];
    const rule = group.follows?.rules.find(
      (entry) => entry.choiceId === selections[group.follows!.groupId]?.[0],
    );
    if (group.follows && !rule?.enabled) return [];
    const parentChoice = group.follows && selections[group.follows.groupId]?.[0];
    const { changes, priceRules } = mergeBusinessChoiceChanges(
      group.choiceRules?.filter(({ when }) => matchesVisibility(when, selections)) ?? [],
    );
    if (group.follows && rule && parentChoice) {
      for (const override of rule.overrides) {
        if (override.price === null || priceRules.has(override.choiceId)) continue;
        priceRules.set(override.choiceId, {
          match: "all",
          conditions: [
            { groupId: group.follows.groupId, choiceId: parentChoice, operator: "selected" },
          ],
        });
      }
    }
    const choices = choicesForRule(group, rule, changes);
    const { min, max: limit } = businessOptionLimits(group);
    if (changes.size && !min && !choices.length) return [];
    const max = Math.min(limit, choices.length);
    const requested = Object.hasOwn(selection, group.id)
      ? selection[group.id]!
      : group.defaultChoiceId
        ? [group.defaultChoiceId]
        : [];
    const selected = [...new Set(requested)]
      .filter((choiceId) => choices.some((choice) => choice.id === choiceId))
      .slice(0, max);
    selections[group.id] = selected;
    for (const choice of choices) {
      if (!selected.includes(choice.id)) continue;
      const amount = parseBusinessPrice(choice.price, currency, group.priceMode !== "replace");
      if (amount === null) priceValid = false;
      else if (group.priceMode === "replace") baseMinor = amount;
      else extraMinor += amount;
    }
    return [{ group, choices, selected, min, max, priceRules }];
  });

  const totalMinor = !priceValid || baseMinor === null ? null : baseMinor + extraMinor;
  return {
    visible,
    selections,
    totalMinor,
    complete: totalMinor !== null && visible.every(({ min, selected }) => selected.length >= min),
  };
}
