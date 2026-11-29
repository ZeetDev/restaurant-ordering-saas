import assert from "node:assert/strict";
import test from "node:test";

import { margheritaMenuExample } from "../data/static/margherita-menu-example.ts";

import {
  businessOptionGroupOrderIssue,
  businessStartingPrice,
  resolveBusinessMenuOptions,
} from "./business-menu-options.ts";
import { businessMenuDraftSchema, validateBusinessMenu } from "./business-setup.ts";
import { freshManualSetup, manualSetupSchema, saveSetupMenuItem } from "./manual-setup-preview.ts";

const configure = (selections = {}) =>
  resolveBusinessMenuOptions(margheritaMenuExample.details.optionGroups, selections, "155", "INR");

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
