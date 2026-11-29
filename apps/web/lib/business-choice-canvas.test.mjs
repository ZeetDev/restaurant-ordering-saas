import assert from "node:assert/strict";
import test from "node:test";

import { margheritaMenuExample } from "../data/static/margherita-menu-example.ts";

import { compileChoiceCanvas, readChoiceCanvas } from "./business-choice-canvas.ts";
import { maxBusinessChoiceRules, resolveBusinessMenuOptions } from "./business-menu-options.ts";

const groupInputs = () =>
  structuredClone(margheritaMenuExample.details.optionGroups).map(({ follows, ...group }) => group);
const medium = { groupId: "size", choiceId: "medium", operator: "selected" };
const thin = { groupId: "base-upgrades", choiceId: "thin", operator: "selected" };
const compile = (groups, graph) => compileChoiceCanvas(groups, graph, maxBusinessChoiceRules);
const preview = (groups, selections) =>
  resolveBusinessMenuOptions(groups, selections, "155", "INR");

test("a canvas condition can drive several actions and later matching prices take precedence", () => {
  const groups = groupInputs();
  const graph = {
    conditions: [
      { id: "medium", when: { match: "all", conditions: [medium] } },
      { id: "medium-and-thin", when: { match: "all", conditions: [medium, thin] } },
    ],
    actions: [
      {
        id: "crust",
        ruleId: "crust",
        groupId: "base-upgrades",
        conditionId: "medium",
        kind: "choices",
        changes: [{ choiceId: "burst", visible: false }],
      },
      {
        id: "tomatoes",
        ruleId: "tomatoes",
        groupId: "veg-toppings",
        conditionId: "medium",
        kind: "choices",
        changes: [{ choiceId: "tomatoes", price: "60" }],
      },
      {
        id: "premium",
        ruleId: "premium",
        groupId: "veg-toppings",
        conditionId: "medium-and-thin",
        kind: "choices",
        changes: [{ choiceId: "tomatoes", price: "75" }],
      },
    ],
  };
  const saved = compile(groups, graph);
  assert.equal(saved.issueByNode.size, 0);
  const reopened = readChoiceCanvas(JSON.parse(JSON.stringify(saved.groups)));
  assert.equal(reopened.conditions.length, 2);
  const { groups: restored } = compile(saved.groups, reopened);
  const regular = preview(restored, { "veg-toppings": ["tomatoes"] });
  const mediumWithTomatoes = preview(restored, {
    size: ["medium"],
    "veg-toppings": ["tomatoes"],
    "base-upgrades": ["burst"],
  });
  const mediumThin = preview(restored, {
    size: ["medium"],
    "veg-toppings": ["tomatoes"],
    "base-upgrades": ["thin"],
  });
  assert.equal(regular.totalMinor, 19500);
  assert.equal(mediumWithTomatoes.totalMinor, 43500);
  assert.deepEqual(mediumWithTomatoes.selections["base-upgrades"], []);
  assert.equal(mediumThin.totalMinor, 47000);
});

test("disconnecting an arrow stops its effect and prevents saving the unfinished canvas", () => {
  const groups = groupInputs();
  const action = {
    id: "show",
    ruleId: "visibility",
    groupId: "veg-toppings",
    conditionId: "when",
    kind: "showGroup",
    changes: [],
  };
  const graph = {
    conditions: [{ id: "when", when: { match: "any", conditions: [medium, thin] } }],
    actions: [action],
  };

  const linked = compile(groups, graph);
  assert.equal(linked.issueByNode.size, 0);
  assert.equal(preview(linked.groups, {}).visible.length, 2);
  assert.equal(preview(linked.groups, { "base-upgrades": ["thin"] }).visible.length, 3);
  assert.equal(preview(linked.groups, { size: ["medium"] }).visible.length, 3);

  const disconnected = compile(linked.groups, {
    ...graph,
    actions: [{ ...action, conditionId: undefined }],
  });
  assert.ok(disconnected.issueByNode.has("when"));
  assert.ok(disconnected.issueByNode.has("show"));
  assert.equal(preview(disconnected.groups, {}).visible.length, 3);

  const backwards = compile(groups, {
    ...graph,
    actions: [{ ...action, groupId: "base-upgrades" }],
  });
  assert.match(backwards.issueByNode.get("show"), /earlier/);
  assert.equal(backwards.groups[1].visibility, undefined);
});

test("canvas compilation preserves older follow-up rules and their selection results", () => {
  const original = structuredClone(margheritaMenuExample.details.optionGroups);
  const compiled = compile(original, readChoiceCanvas(original));
  assert.equal(compiled.issueByNode.size, 0);
  for (const [index, group] of original.entries())
    assert.deepEqual(compiled.groups[index].follows, group.follows);
  const guest = { size: ["medium"], "veg-toppings": ["tomatoes"], "base-upgrades": ["burst"] };
  assert.equal(preview(compiled.groups, guest).totalMinor, preview(original, guest).totalMinor);
});
