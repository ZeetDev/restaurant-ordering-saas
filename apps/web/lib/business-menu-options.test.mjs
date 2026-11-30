import assert from "node:assert/strict";
import test from "node:test";

import { margheritaMenuExample } from "../data/static/margherita-menu-example.ts";

import {
  businessAnswerChanges,
  businessOptionGroupOrderIssue,
  businessStartingPrice,
  duplicateBusinessChoiceGroup,
  maxBusinessOptionGroups,
  resolveBusinessMenuOptions,
  updateBusinessAnswerChanges,
} from "./business-menu-options.ts";
import { businessMenuDraftSchema, validateBusinessMenu } from "./business-setup.ts";
import { freshManualSetup, manualSetupSchema, saveSetupMenuItem } from "./manual-setup-preview.ts";

const configure = (selections = {}) =>
  resolveBusinessMenuOptions(margheritaMenuExample.details.optionGroups, selections, "155", "INR");

test("duplicating a choice group gives its choices new IDs and preserves the default and limits", () => {
  const [size, ...otherGroups] = margheritaMenuExample.details.optionGroups;
  const source = {
    ...otherGroups[0],
    name: "Extra toppings",
    multiple: true,
    required: true,
    min: 1,
    max: 2,
    defaultChoiceId: otherGroups[0].choices[0].id,
  };
  const conflicts = [source, { ...source, name: "EXTRA TOPPINGS (COPY)" }];
  const duplicate = duplicateBusinessChoiceGroup(source, conflicts);
  assert.equal(duplicate.name, "Extra toppings (copy 2)");
  assert.notEqual(duplicate.id, source.id);
  assert.deepEqual(
    duplicate.choices.map(({ id, ...choice }) => choice),
    source.choices.map(({ id, ...choice }) => choice),
  );
  assert.ok(duplicate.choices.every((choice, index) => choice.id !== source.choices[index].id));
  assert.equal(duplicate.defaultChoiceId, duplicate.choices[0].id);
  assert.deepEqual(
    [duplicate.required, duplicate.multiple, duplicate.min, duplicate.max],
    [true, true, 1, 2],
  );
  assert.equal(duplicate.follows, undefined);
  assert.equal(duplicate.choiceRules, undefined);
  assert.equal(duplicate.visibility, undefined);
  const longName = duplicateBusinessChoiceGroup({ ...source, name: "A".repeat(60) }, conflicts);
  assert.equal(longName.name.length, 60);
  assert.match(longName.name, / \(copy\)$/);
  assert.equal(duplicateBusinessChoiceGroup(size, [size]), undefined);
  assert.equal(
    duplicateBusinessChoiceGroup(source, Array(maxBusinessOptionGroups).fill(source)),
    undefined,
  );
});

test("display conditions combine earlier single and multiple choices and survive saving", () => {
  const draft = structuredClone(margheritaMenuExample);
  const [sizes, base, toppings] = draft.details.optionGroups;
  toppings.follows = undefined;
  base.visibility = {
    match: "all",
    conditions: [
      { groupId: sizes.id, choiceId: "medium", operator: "selected" },
      { groupId: toppings.id, choiceId: "mushrooms", operator: "selected" },
      { groupId: toppings.id, choiceId: "corn", operator: "notSelected" },
    ],
  };
  draft.details.optionGroups = [sizes, toppings, base];
  assert.equal(businessStartingPrice(draft.details.optionGroups, "INR"), "155.00");
  assert.match(businessOptionGroupOrderIssue([sizes, base, toppings]), /Veg toppings/);
  const saved = saveSetupMenuItem(
    freshManualSetup(),
    draft,
    "INR",
    "5bdf26de-8de3-4bb5-b31e-329dcd2b2353",
  );
  assert.deepEqual(saved.errors, {});
  const restored = manualSetupSchema.parse(JSON.parse(JSON.stringify(saved.value)));
  const resolve = (selection) =>
    resolveBusinessMenuOptions(restored.menu[0].details.optionGroups, selection, "155", "INR");
  assert.equal(
    resolve({ size: ["medium"], "veg-toppings": ["mushrooms"], "base-upgrades": ["thin"] })
      .totalMinor,
    44500,
  );
  assert.equal(
    resolve({ size: ["medium"], "veg-toppings": ["mushrooms", "corn"] }).visible.length,
    2,
  );
  assert.equal(resolve({ size: ["regular"], "veg-toppings": ["mushrooms"] }).visible.length, 2);
  restored.menu[0].details.optionGroups[2].visibility.match = "any";
  assert.equal(resolve({ size: ["regular"], "veg-toppings": ["mushrooms"] }).visible.length, 3);
  base.visibility.conditions.push({ groupId: toppings.id, choiceId: "corn", operator: "selected" });
  assert.match(validateBusinessMenu(draft, "INR")["group-2-visibility"], /different choice/);
});

test("a negative match does not reveal a dependent group when its source group is hidden", () => {
  const [sizes, base, toppings] = structuredClone(margheritaMenuExample.details.optionGroups);
  toppings.visibility = {
    match: "all",
    conditions: [{ groupId: base.id, choiceId: "thin", operator: "notSelected" }],
  };
  delete toppings.follows;
  const result = resolveBusinessMenuOptions(
    [sizes, base, toppings],
    { size: ["giant"] },
    "155",
    "INR",
  );
  assert.deepEqual(
    result.visible.map(({ group }) => group.id),
    ["size"],
  );
});

test("reordering keeps follow-up groups after their parent and preserves saved display order", () => {
  const draft = structuredClone(margheritaMenuExample);
  const [size, base, toppings] = draft.details.optionGroups;
  assert.match(
    businessOptionGroupOrderIssue([base, size, toppings]),
    /Upgrade your base.*Select a size/,
  );
  size.choices.reverse();
  draft.details.optionGroups = [size, toppings, base];
  assert.equal(businessOptionGroupOrderIssue(draft.details.optionGroups), undefined);

  const id = "5bdf26de-8de3-4bb5-b31e-329dcd2b2352";
  const saved = saveSetupMenuItem(freshManualSetup(), draft, "INR", id);
  assert.deepEqual(saved.errors, {});
  const restored = manualSetupSchema.parse(JSON.parse(JSON.stringify(saved.value)));
  const result = resolveBusinessMenuOptions(
    restored.menu[0].details.optionGroups,
    {},
    "155",
    "INR",
  );
  assert.deepEqual(
    result.visible.map(({ group }) => group.id),
    ["size", "veg-toppings", "base-upgrades"],
  );
  assert.deepEqual(
    result.visible[0].choices.map(({ id }) => id),
    ["monster", "giant", "large", "medium", "regular"],
  );
  assert.deepEqual(result.selections.size, ["regular"]);
});

test("Margherita shows all sizes and prices dependent groups in integer minor units", () => {
  assert.deepEqual(validateBusinessMenu(margheritaMenuExample, "INR"), {});
  assert.equal(configure().visible[0].choices.length, 5);
  assert.equal(configure().totalMinor, 15500);
  const medium = configure({
    size: ["medium"],
    "base-upgrades": ["thin"],
    "veg-toppings": ["mushrooms"],
  });
  assert.equal(medium.totalMinor, 46500);
  const large = configure({ ...medium.selections, size: ["large"] });
  assert.equal(large.totalMinor, 61500);
  assert.deepEqual(
    large.visible[1].choices.map(({ id }) => id),
    ["thin"],
  );
  assert.equal(large.visible[2].choices[0].price, "80");
  const giant = configure({ ...large.selections, size: ["giant"] });
  assert.equal(giant.totalMinor, 82500);
  assert.deepEqual(Object.keys(giant.selections), ["size"]);
  assert.equal(configure({ ...giant.selections, size: ["monster"] }).totalMinor, 135000);
});

test("price rules discard unavailable and repeated choices on parent changes", () => {
  const medium = configure({ size: ["medium"], "base-upgrades": ["burst"] });
  assert.equal(medium.totalMinor, 50400);
  const large = configure({
    ...medium.selections,
    size: ["large", "medium"],
    "veg-toppings": ["corn", "corn", "absent"],
  });
  assert.equal(large.totalMinor, 57500);
  assert.deepEqual(large.selections["base-upgrades"], []);
  assert.deepEqual(large.selections["veg-toppings"], ["corn"]);
  assert.equal(configure({ size: [] }).complete, false);
});

test("any group can drive follow-ups and saved restrictions determine valid selections", () => {
  const draft = structuredClone(margheritaMenuExample);
  const [parent, followUp] = draft.details.optionGroups;
  parent.name = "Spice level";
  followUp.name = "Sauce";
  followUp.required = true;
  followUp.multiple = true;
  followUp.min = 2;
  followUp.max = 2;
  assert.match(validateBusinessMenu(draft, "INR")["group-1-follows"], /at least 2/);
  followUp.min = 1;
  followUp.max = 1;
  assert.deepEqual(validateBusinessMenu(draft, "INR"), {});
  const result = resolveBusinessMenuOptions(
    draft.details.optionGroups,
    { size: ["medium"], "base-upgrades": ["thin", "burst"] },
    "155",
    "INR",
  );
  assert.equal(result.complete, true);
  assert.equal(result.totalMinor, 40500);
  assert.deepEqual(result.selections["base-upgrades"], ["thin"]);
  followUp.follows.groupId = "veg-toppings";
  assert.match(validateBusinessMenu(draft, "INR")["group-1-follows"], /earlier/);
});

test("new rules persist through item save and old additive menu items still load", () => {
  const id = "5bdf26de-8de3-4bb5-b31e-329dcd2b2351";
  const result = saveSetupMenuItem(freshManualSetup(), margheritaMenuExample, "INR", id);
  assert.deepEqual(result.errors, {});
  const restored = manualSetupSchema.parse(JSON.parse(JSON.stringify(result.value)));
  assert.deepEqual(
    restored.menu[0].details.optionGroups,
    margheritaMenuExample.details.optionGroups,
  );

  const legacy = businessMenuDraftSchema.parse({
    name: "Coffee",
    price: "50",
    category: "Drinks",
    details: {
      optionGroups: [
        {
          id: "milk",
          name: "Milk",
          required: false,
          multiple: false,
          choices: [{ id: "oat", label: "Oat milk", price: "20" }],
        },
      ],
    },
  });
  assert.deepEqual(validateBusinessMenu(legacy, "INR"), {});
  assert.equal(
    resolveBusinessMenuOptions(legacy.details.optionGroups, { milk: ["oat"] }, "50", "INR")
      .totalMinor,
    7000,
  );
});

test("per-choice rules combine answers, reprice retained toppings and clear unavailable crusts", () => {
  const draft = structuredClone(margheritaMenuExample);
  const [size, crust, toppings] = draft.details.optionGroups;
  delete crust.follows;
  delete toppings.follows;
  crust.required = true;
  const is = (groupId, choiceId) => ({ groupId, choiceId, operator: "selected" });
  crust.choiceRules = [
    {
      id: "hide-burst",
      when: { match: "all", conditions: [is(size.id, "medium")] },
      changes: [{ choiceId: "burst", visible: false }],
    },
  ];
  toppings.choiceRules = [
    {
      id: "bigger-pizza",
      when: { match: "any", conditions: [is(size.id, "medium"), is(size.id, "large")] },
      changes: [{ choiceId: "tomatoes", price: "60" }],
    },
    {
      id: "medium-and-thin",
      when: { match: "all", conditions: [is(size.id, "medium"), is(crust.id, "thin")] },
      changes: [
        { choiceId: "tomatoes", price: "75" },
        { choiceId: "corn", visible: false },
      ],
    },
  ];
  draft.price = "";
  assert.match(businessOptionGroupOrderIssue([size, toppings, crust]), /Upgrade your base/);
  const saved = saveSetupMenuItem(
    freshManualSetup(),
    draft,
    "INR",
    "5bdf26de-8de3-4bb5-b31e-329dcd2b2354",
  );
  assert.deepEqual(saved.errors, {});
  const [item] = manualSetupSchema.parse(JSON.parse(JSON.stringify(saved.value))).menu;
  assert.equal(item.price, 155);
  assert.deepEqual(item.details.optionGroups, draft.details.optionGroups);

  const resolve = (selection) =>
    resolveBusinessMenuOptions(item.details.optionGroups, selection, "155", "INR");
  const regular = resolve({
    [size.id]: ["regular"],
    [crust.id]: ["burst"],
    [toppings.id]: ["tomatoes", "corn"],
  });
  assert.equal(regular.totalMinor, 33400);
  const medium = resolve({ ...regular.selections, [size.id]: ["medium"] });
  assert.equal(medium.complete, false);
  assert.deepEqual(medium.selections[crust.id], []);
  assert.deepEqual(medium.selections[toppings.id], ["tomatoes", "corn"]);
  assert.equal(medium.totalMinor, 47500);

  const thin = resolve({ ...medium.selections, [crust.id]: ["thin"] });
  assert.equal(thin.complete, true);
  assert.deepEqual(thin.selections[toppings.id], ["tomatoes"]);
  assert.equal(thin.totalMinor, 47000);
  item.details.optionGroups[2].choiceRules.reverse();
  assert.equal(resolve(thin.selections).totalMinor, 45500);

  const back = resolve({ ...thin.selections, [size.id]: ["regular"] });
  assert.deepEqual(back.selections[crust.id], ["thin"]);
  assert.deepEqual(back.selections[toppings.id], ["tomatoes"]);
  assert.equal(back.totalMinor, 21500);
});

test("choice-rule validation points to incomplete conditions, misplaced dependencies and invalid prices", () => {
  const draft = structuredClone(margheritaMenuExample);
  const [size, crust] = draft.details.optionGroups;
  const errors = () => validateBusinessMenu(draft, "INR");
  crust.choiceRules = [{ id: "crust", when: { match: "all", conditions: [] }, changes: [] }];
  assert.match(errors()["group-1-rule-0-when"], /Add at least one/);
  assert.match(errors()["group-1-rule-0"], /Choose what/);
  const [rule] = crust.choiceRules;
  rule.when.conditions = [{ groupId: crust.id, choiceId: "thin", operator: "selected" }];
  rule.changes = [{ choiceId: "burst", price: "0.001" }];
  assert.match(errors()["group-1-rule-0-when"], /earlier group/);
  assert.match(errors()["group-1-rule-0-change-0-price"], /valid price/);
  rule.when.conditions = [{ groupId: size.id, choiceId: "medium", operator: "selected" }];
  rule.changes = [{ choiceId: "burst", visible: false }];
  size.choices[0].price = "";
  draft.price = "";
  assert.deepEqual(Object.keys(errors()), ["group-0-choice-0-price"]);
});

test("editing prices by answer supports bulk changes and preserves more specific saved rules", () => {
  const [size, crust, toppings] = structuredClone(margheritaMenuExample.details.optionGroups);
  delete toppings.follows;
  const answer = { groupId: size.id, choiceId: "medium" };
  const combination = {
    id: "medium-and-thin",
    when: {
      match: "all",
      conditions: [
        { ...answer, operator: "selected" },
        { groupId: crust.id, choiceId: "thin", operator: "selected" },
      ],
    },
    changes: [{ choiceId: "tomatoes", price: "75" }],
  };
  toppings.choiceRules = [combination];

  let edited = updateBusinessAnswerChanges(
    toppings,
    answer,
    ["tomatoes", "mushrooms"],
    "price",
    "60",
  );
  edited = updateBusinessAnswerChanges(edited, answer, ["mushrooms"], "visible", false);
  const resolve = (selection) =>
    resolveBusinessMenuOptions([size, crust, edited], selection, "155", "INR");
  const selection = { size: ["medium"], "veg-toppings": ["tomatoes", "mushrooms"] };
  const simple = resolve(selection);
  assert.equal(simple.totalMinor, 43500);
  assert.deepEqual(simple.selections["veg-toppings"], ["tomatoes"]);
  assert.deepEqual(edited.choiceRules[1], combination);

  const specific = resolve({ ...selection, [crust.id]: ["thin"] });
  assert.equal(specific.totalMinor, 48000);
  assert.deepEqual(specific.visible[2].priceRules.get("tomatoes"), combination.when);

  edited = updateBusinessAnswerChanges(
    edited,
    answer,
    ["tomatoes", "mushrooms"],
    "price",
    undefined,
  );
  const remaining = businessAnswerChanges(edited, answer);
  assert.equal(remaining.has("tomatoes"), false);
  assert.equal(remaining.get("mushrooms").visible, false);
  assert.equal(resolve(selection).totalMinor, 41500);
  edited = updateBusinessAnswerChanges(edited, answer, ["mushrooms"], "visible", undefined);
  assert.deepEqual(edited.choiceRules, [combination]);
});
