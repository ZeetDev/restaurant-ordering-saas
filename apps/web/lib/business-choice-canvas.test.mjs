import assert from "node:assert/strict";
import test from "node:test";

import { margheritaMenuExample } from "../data/static/margherita-menu-example.ts";

import {
  canvasActionLinkId,
  canvasAnswerLinkId,
  canvasGroupId,
  compileChoiceCanvas,
  readChoiceCanvas,
  removeChoiceCanvasSelection,
} from "./business-choice-canvas.ts";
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

test("deleting a mixed canvas selection removes only selected cards and affected connections", () => {
  const groups = groupInputs();
  const graph = {
    conditions: [
      { id: "size-condition", when: { match: "all", conditions: [medium] } },
      { id: "crust-condition", when: { match: "all", conditions: [thin] } },
    ],
    actions: [
      {
        id: "extra",
        kind: "choices",
        conditionId: "size-condition",
        groupId: "base-upgrades",
        changes: [],
      },
      {
        id: "show",
        kind: "showGroup",
        conditionId: "crust-condition",
        groupId: "veg-toppings",
        changes: [],
      },
    ],
  };
  const result = removeChoiceCanvasSelection(groups, graph, {
    nodeIds: new Set([canvasGroupId("size"), "size-condition"]),
    edgeIds: new Set([canvasActionLinkId("show")]),
  });
  assert.deepEqual(
    result.groups.map(({ id }) => id),
    groups.slice(1).map(({ id }) => id),
  );
  assert.deepEqual(result.graph.conditions, [graph.conditions[1]]);
  assert.deepEqual(
    result.graph.actions.map(({ conditionId }) => conditionId),
    [undefined, undefined],
  );
  assert.equal(graph.actions[0].conditionId, "size-condition");
});

test("group deletion protects surviving answer links and allows removing their selected connections", () => {
  const groups = groupInputs();
  const graph = {
    conditions: [{ id: "when", when: { match: "all", conditions: [medium, thin] } }],
    actions: [],
  };
  const nodeIds = new Set([canvasGroupId("size")]);
  const blocked = removeChoiceCanvasSelection(groups, graph, { nodeIds, edgeIds: new Set() });
  assert.match(blocked.issue, /conditions/);
  const allowed = removeChoiceCanvasSelection(groups, graph, {
    nodeIds,
    edgeIds: new Set([canvasAnswerLinkId("size", "medium", "when")]),
  });
  assert.deepEqual(allowed.graph.conditions[0].when.conditions, [thin]);
});

test("legacy follow-up groups must stay with the group they follow or be selected for removal too", () => {
  const [first, second, ...remaining] = groupInputs();
  const groups = [first, { ...second, follows: { groupId: first.id, rules: [] } }, ...remaining];
  const graph = { conditions: [], actions: [] };
  const selection = { nodeIds: new Set([canvasGroupId(first.id)]), edgeIds: new Set() };
  assert.match(
    removeChoiceCanvasSelection(groups, graph, selection).issue,
    /follows a selected group/,
  );
  selection.nodeIds.add(canvasGroupId(second.id));
  assert.deepEqual(removeChoiceCanvasSelection(groups, graph, selection).groups, remaining);
});
