"use client";

import "@xyflow/react/base.css";

import { type DragEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/m3e/empty";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/m3e/resizable";
import { Separator } from "@workspace/ui/components/m3e/separator";
import { FloatingToolbar } from "@workspace/ui/components/m3e/toolbar";
import {
  Background,
  BackgroundVariant,
  type Connection,
  ConnectionLineType,
  type Edge,
  type EdgeChangeset,
  MarkerType,
  type NodeChangeset,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useKeyPress,
  useReactFlow,
  type XYPosition,
} from "@xyflow/react";

import {
  type CanvasAction,
  canvasAnswerHandle,
  type CanvasCondition,
  canvasGroupId,
  type ChoiceCanvas,
  choiceCanvasTargetIssue,
  compileChoiceCanvas,
  readChoiceCanvas,
} from "@/lib/business-choice-canvas";
import {
  businessOptionDependencies,
  type BusinessOptionGroup,
  businessOptionGroupOrderIssue,
  type BusinessOptionSelections,
  matchesVisibility,
  maxBusinessChoiceRules,
  resolveBusinessMenuOptions,
} from "@/lib/business-menu-options";
import { currencyDigits, parseBusinessPrice } from "@/lib/business-money";

import { CanvasActionFields, CanvasConditionFields } from "./business-menu-canvas-inspector";
import { canvasLayoutKey, readCanvasLayout, saveCanvasLayout } from "./business-menu-canvas-layout";
import {
  BusinessMenuCanvasNode,
  type CanvasStep,
  canvasStep,
  type MenuCanvasNode,
} from "./business-menu-canvas-node";
import styles from "./business-menu-choice-canvas.module.css";
import { BusinessMenuChoiceOrder } from "./business-menu-choice-order";
import { BusinessMenuGroupFields, choiceName, groupName } from "./business-menu-group-fields";
import { BusinessMenuGuestPreview } from "./business-menu-guest-preview";

const nodeTypes = { menuStep: BusinessMenuCanvasNode };
const dragData = "application/x-menu-step";
const maxActions = 8 * (maxBusinessChoiceRules + 1);
const desktopCanvasTop = 76;
const compactCanvasTop = 132;
const canvasTop = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 52rem)").matches
    ? compactCanvasTop
    : desktopCanvasTop;
const canvasFit = (top: number) => ({
  padding: { top: `${top}px` as const, bottom: "88px" as const, x: "6%" as const },
  maxZoom: 1,
});
const columnStart = { group: 0, condition: 414, action: 828 };
const cardWidth = 336;
const compactStepLabel = { group: "Group", condition: "When", action: "Then" };
const panKey = "Space";
const marker = {
  type: MarkerType.ArrowClosed,
  color: "var(--md-sys-color-outline)",
  width: 18,
  height: 18,
};
const activeMarker = { ...marker, color: "var(--md-sys-color-primary)" };

type CanvasLink = Edge<{ answer?: boolean }>;
type CanvasPanel = { kind: "edit"; id: string } | { kind: "order" };

function updateSelection(
  previous: ReadonlySet<string>,
  changes: readonly { id: string; selected: boolean }[],
) {
  const next = new Set(previous);
  for (const { id, selected } of changes) {
    if (selected) next.add(id);
    else next.delete(id);
  }
  return next;
}

const wideCanvas = () => window.matchMedia("(width > 61.25rem)");

function subscribeToCanvasWidth(onChange: () => void) {
  const query = wideCanvas();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
type Props = {
  groups: BusinessOptionGroup[];
  currency: string;
  errors: Record<string, string>;
  itemName: string;
  basePrice: string;
  startingPrice: string | null;
  blocked?: boolean;
  reviewRequest: number;
  initialCanvas?: ChoiceCanvas;
  onChange: (groups: BusinessOptionGroup[], graph: ChoiceCanvas, issue: string | undefined) => void;
};

function UiCanvas({
  groups,
  currency,
  errors,
  itemName,
  basePrice,
  startingPrice,
  blocked,
  reviewRequest,
  initialCanvas,
  onChange,
}: Props) {
  const [graph, setGraph] = useState(() => initialCanvas ?? readChoiceCanvas(groups));
  const [fitOnOpen] = useState(
    () =>
      groups.length > 1 &&
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 62rem)").matches,
  );
  const layoutKey = canvasLayoutKey(groups);
  const [positions, setPositions] = useState(() => readCanvasLayout(layoutKey, graph));
  const [openingViewport] = useState(() => {
    const anchor = groups[0] && positions[canvasGroupId(groups[0].id)];
    const zoom =
      typeof window === "undefined" ? 1 : Math.min(1, (window.innerWidth - 44) / cardWidth);
    return {
      x: 24 - (anchor?.x ?? 0) * zoom,
      y: canvasTop() - (anchor?.y ?? 0) * zoom,
      zoom,
    };
  });
  const [panel, setPanel] = useState<CanvasPanel>();
  const desktop = useSyncExternalStore(
    subscribeToCanvasWidth,
    () => wideCanvas().matches,
    () => false,
  );
  const [previewOpen, setPreviewOpen] = useState(
    () => typeof window !== "undefined" && wideCanvas().matches,
  );
  const showPreview = previewOpen && (desktop || !panel);
  const [inspectorSize, setInspectorSize] = useState("30%");
  const [previewSize, setPreviewSize] = useState("30%");
  const [selectedNodes, setSelectedNodes] = useState<ReadonlySet<string>>(() => new Set());
  const [selectedEdges, setSelectedEdges] = useState<ReadonlySet<string>>(() => new Set());
  const [connectingByTap, setConnectingByTap] = useState(false);
  const [selection, setSelection] = useState<BusinessOptionSelections>({});
  const [notice, setNotice] = useState("");
  const [message, setMessage] = useState("");
  const [previousErrors, setPreviousErrors] = useState<Record<string, string>>({});
  const [previousRequest, setPreviousRequest] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const panelTitle = useRef<HTMLHeadingElement>(null);
  const previewTitle = useRef<HTMLHeadingElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const restorePreviewFocus = useRef(false);
  const linkCompleted = useRef(false);
  const flow = useReactFlow<MenuCanvasNode, CanvasLink>();
  const panKeyHeld = useKeyPress(panKey, { preventDefault: false });
  const { feedback } = useHaptics();
  const compiled = useMemo(
    () => compileChoiceCanvas(groups, graph, maxBusinessChoiceRules),
    [groups, graph],
  );
  const firstIssue = compiled.issueByNode.entries().next().value;
  const result = useMemo(
    () => resolveBusinessMenuOptions(compiled.groups, selection, basePrice, currency),
    [compiled.groups, selection, basePrice, currency],
  );
  const scale = 10 ** currencyDigits(currency);
  const editingId = panel?.kind === "edit" ? panel.id : undefined;
  const editingGroupIndex = groups.findIndex(({ id }) => canvasGroupId(id) === editingId);
  const editingGroup = groups[editingGroupIndex];
  const editingCondition = graph.conditions.find(({ id }) => id === editingId);
  const editingAction = graph.actions.find(({ id }) => id === editingId);
  const matched = new Set(
    showPreview
      ? graph.conditions
          .filter(({ when }) => matchesVisibility(when, result.selections))
          .map(({ id }) => id)
      : [],
  );
  const groupY = (index: number) =>
    groups.slice(0, index).reduce((sum, group) => sum + 156 + group.choices.length * 46, 0);

  useEffect(() => {
    if (!layoutKey || !Object.keys(positions).length) return;
    const timer = window.setTimeout(() => saveCanvasLayout(layoutKey, graph, positions), 160);
    return () => window.clearTimeout(timer);
  }, [graph, layoutKey, positions]);

  useEffect(() => {
    if (reviewRequest > 0) panelTitle.current?.focus({ preventScroll: true });
  }, [reviewRequest]);

  if (reviewRequest !== previousRequest || errors !== previousErrors) {
    setPreviousRequest(reviewRequest);
    setPreviousErrors(errors);
    const field = Object.keys(errors).find((key) => /^group-\d+-/.test(key));
    const [, groupAt, kind, ruleAt] = field?.split("-") ?? [];
    const group = groups[Number(groupAt)];
    const groupId = group && canvasGroupId(group.id);
    let id = reviewRequest !== previousRequest ? firstIssue?.[0] : undefined;
    if (!id && group && (kind === "rule" || kind === "visibility")) {
      const rule = group.choiceRules?.[Number(ruleAt)];
      id = graph.actions.find(
        (action) =>
          action.groupId === group.id &&
          (kind === "visibility" ? action.kind === "showGroup" : action.ruleId === rule?.id),
      )?.id;
    }
    const stepId = id ?? groupId;
    if (stepId) {
      setPanel({ kind: "edit", id: stepId });
      setSelectedNodes(new Set([stepId]));
      setSelectedEdges(new Set());
    }
  }

  function openStep(id: string) {
    if (blocked) return;
    setPanel({ kind: "edit", id });
    setSelectedNodes(new Set([id]));
    setSelectedEdges(new Set());
    setMessage("");
    requestAnimationFrame(() => panelTitle.current?.focus({ preventScroll: true }));
    feedback("selection");
  }

  function placeNode(
    kind: CanvasStep,
    id: string,
    data: Omit<MenuCanvasNode["data"], "kind" | "currency" | "onEdit" | "onRemove" | "issue">,
    y: number,
  ): MenuCanvasNode {
    const issue = compiled.issueByNode.get(id);
    return {
      id,
      type: "menuStep",
      width: cardWidth,
      position: positions[id] ?? { x: columnStart[kind], y },
      selected: selectedNodes.has(id),
      draggable: !blocked,
      connectable: !blocked,
      deletable: false,
      dragHandle: `.${styles.nodeHeader}`,
      ariaLabel: `${canvasStep[kind].label}, ${data.title}${issue ? `. ${issue}` : ""}`,
      data: { ...data, kind, currency, onEdit: openStep, onRemove: removeStep, issue },
    };
  }

  const nodes = [
    ...groups.map((group, index) => {
      return placeNode(
        "group",
        canvasGroupId(group.id),
        {
          title: groupName(group, index),
          order: index + 1,
          subtitle:
            group.priceMode === "replace" ? "Sets the item price" : "Adds to the item price",
          lines: group.choices.map((choice, at) => {
            const price = parseBusinessPrice(choice.price, currency, group.priceMode !== "replace");
            return {
              id: choice.id,
              text: choiceName(choice, at),
              detail: price === 0 ? "Included" : undefined,
              price: price === null || price === 0 ? undefined : price / scale,
              extra: group.priceMode !== "replace",
            };
          }),
        },
        groupY(index),
      );
    }),
    ...graph.conditions.map((condition, index) =>
      placeNode(
        "condition",
        condition.id,
        {
          title: "When guests choose",
          subtitle:
            condition.when.conditions.length > 1
              ? condition.when.match === "all"
                ? "All answers must match"
                : "Any answer can match"
              : undefined,
          lines: condition.when.conditions.map(({ groupId, choiceId, operator }) => {
            const at = groups.findIndex((group) => group.id === groupId);
            const group = groups[at];
            const choiceAt = group?.choices.findIndex((choice) => choice.id === choiceId) ?? -1;
            const choice = group?.choices[choiceAt];
            return {
              id: choiceId,
              text:
                group && choice
                  ? `${groupName(group, at)} · ${choiceName(choice, choiceAt)}`
                  : "Unavailable answer",
              detail: operator === "notSelected" ? "Skipped" : undefined,
            };
          }),
          active: matched.has(condition.id),
        },
        index * 330,
      ),
    ),
    ...graph.actions.map((action, index) => {
      const at = groups.findIndex(({ id }) => id === action.groupId);
      const group = groups[at];
      return placeNode(
        "action",
        action.id,
        {
          title: group ? groupName(group, at) : "What changes?",
          subtitle:
            action.kind === "showGroup"
              ? "Show this group when the condition matches"
              : action.changes.length
                ? undefined
                : "Change a price or choice availability",
          lines:
            action.kind === "choices" && group
              ? action.changes.map((change) => {
                  const choiceAt = group.choices.findIndex(({ id }) => id === change.choiceId);
                  const choice = group.choices[choiceAt];
                  const price =
                    change.price === undefined
                      ? null
                      : parseBusinessPrice(change.price, currency, true);
                  return {
                    id: change.choiceId,
                    text: choice ? choiceName(choice, choiceAt) : "Unavailable choice",
                    detail:
                      change.visible === false
                        ? "Hide"
                        : change.visible === true
                          ? "Show"
                          : undefined,
                    price: price === null ? undefined : price / scale,
                    extra: price !== 0,
                  };
                })
              : undefined,
          active: !!(
            action.conditionId &&
            matched.has(action.conditionId) &&
            !compiled.issueByNode.has(action.id)
          ),
        },
        index * 330,
      );
    }),
  ];

  function makeEdge(
    id: string,
    source: string,
    target: string,
    sourceHandle: string,
    answer: boolean,
    active: boolean,
  ): CanvasLink {
    return {
      id,
      source,
      sourceHandle,
      target,
      targetHandle: "in",
      type: "smoothstep",
      data: { answer },
      ariaLabel: answer ? "Guest answer to condition" : "Condition to action",
      selected: selectedEdges.has(id),
      deletable: !blocked,
      reconnectable: false,
      interactionWidth: 24,
      className: active ? styles.activeEdge : undefined,
      markerEnd: active ? activeMarker : marker,
    };
  }

  const edges = [
    ...graph.conditions.flatMap(({ id, when }) =>
      when.conditions.map(({ groupId, choiceId }) =>
        makeEdge(
          encodeURIComponent(JSON.stringify([groupId, choiceId, id])),
          canvasGroupId(groupId),
          id,
          canvasAnswerHandle(choiceId),
          true,
          matched.has(id),
        ),
      ),
    ),
    ...graph.actions.flatMap(({ id, conditionId }) =>
      conditionId
        ? [makeEdge(`to:${id}`, conditionId, id, "out", false, matched.has(conditionId))]
        : [],
    ),
  ];

  function publish(next: ChoiceCanvas, source = groups) {
    const { groups: nextGroups, issueByNode } = compileChoiceCanvas(
      source,
      next,
      maxBusinessChoiceRules,
    );
    setGraph(next);
    onChange(nextGroups, next, issueByNode.values().next().value);
  }

  function saveCondition(condition: CanvasCondition) {
    publish({
      ...graph,
      conditions: graph.conditions.map((entry) => (entry.id === condition.id ? condition : entry)),
    });
  }

  function saveAction(action: CanvasAction) {
    publish({
      ...graph,
      actions: graph.actions.map((entry) => (entry.id === action.id ? action : entry)),
    });
  }

  function selectPreview(groupId: string, choiceIds: string[]) {
    const next = resolveBusinessMenuOptions(
      compiled.groups,
      { ...result.selections, [groupId]: choiceIds },
      basePrice,
      currency,
    );
    const removed = result.visible.flatMap(({ group, choices, selected }) =>
      choices
        .filter(
          ({ id }) =>
            group.id !== groupId &&
            selected.includes(id) &&
            !next.selections[group.id]?.includes(id),
        )
        .map(({ label }) => label.trim() || "an unnamed choice"),
    );
    setSelection(next.selections);
    setNotice(removed.length ? `Removed ${removed.join(", ")} for this combination.` : "");
    feedback("selection");
  }

  function reveal(position: XYPosition) {
    const width = stage.current?.clientWidth ?? 0;
    const height = stage.current?.clientHeight ?? 0;
    if (!width || !height) return;
    const { zoom, x, y } = flow.getViewport();
    const nodeWidth = cardWidth + 12;
    const onScreen =
      position.x * zoom + x >= 0 &&
      (position.x + nodeWidth) * zoom + x <= width &&
      position.y * zoom + y >= canvasTop() &&
      position.y * zoom + y + 80 <= height;
    if (width >= 620 && onScreen) return;
    const nextZoom = Math.min(width < 620 ? (width - 45) / nodeWidth : 1, 1);
    void flow.setViewport({
      x: 24 - position.x * nextZoom,
      y: canvasTop() - position.y * nextZoom,
      zoom: nextZoom,
    });
  }

  function addStep(kind: CanvasStep, position?: XYPosition, conditionId?: string) {
    if (
      blocked ||
      (kind === "group" && groups.length >= 8) ||
      (kind === "action" && graph.actions.length >= maxActions) ||
      (kind === "condition" && graph.conditions.length >= maxActions)
    )
      return;
    const key = crypto.randomUUID();
    const id = kind === "group" ? canvasGroupId(key) : `${kind}:${key}`;
    const y =
      kind === "group"
        ? groupY(groups.length)
        : (kind === "condition" ? graph.conditions.length : graph.actions.length) * 330;
    if (position) setPositions((previous) => ({ ...previous, [id]: position }));
    if (kind === "group") {
      publish(graph, [
        ...groups,
        {
          id: key,
          name: "",
          required: false,
          multiple: true,
          choices: [{ id: crypto.randomUUID(), label: "", price: "0" }],
        },
      ]);
    } else if (kind === "condition") {
      publish({
        ...graph,
        conditions: [...graph.conditions, { id, when: { match: "all", conditions: [] } }],
      });
    } else {
      publish({
        ...graph,
        actions: [...graph.actions, { id, ruleId: key, conditionId, kind: "choices", changes: [] }],
      });
    }
    openStep(id);
    if (!position) requestAnimationFrame(() => reveal({ x: columnStart[kind], y }));
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    const kind = event.dataTransfer.getData(dragData);
    if (kind !== "group" && kind !== "condition" && kind !== "action") return;
    event.preventDefault();
    addStep(kind, flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }));
  }

  function connectionIssue(link: Connection | CanvasLink) {
    if (blocked) return "Wait for the item to finish saving.";
    const condition = graph.conditions.find(({ id }) => id === link.target);
    if (condition && link.sourceHandle) {
      const group = groups.find(({ id }) => canvasGroupId(id) === link.source);
      const choice = group?.choices.find(({ id }) => canvasAnswerHandle(id) === link.sourceHandle);
      if (!group || !choice) return "Connect a guest answer to this condition.";
      const inputs = condition.when.conditions;
      if (inputs.some(({ choiceId }) => choiceId === choice.id))
        return "That answer is already connected.";
      if (inputs.length >= 12) return "One condition can use up to 12 answers.";
      for (const action of graph.actions) {
        if (action.conditionId !== condition.id || !action.groupId) continue;
        const issue = choiceCanvasTargetIssue(
          groups,
          {
            match: "all",
            conditions: [{ groupId: group.id, choiceId: choice.id, operator: "selected" }],
          },
          action.groupId,
        );
        if (issue) return issue;
      }
      return;
    }
    const action = graph.actions.find(({ id }) => id === link.target);
    const source = graph.conditions.find(({ id }) => id === link.source);
    if (!action || !source)
      return "Connect a guest answer to a condition, or a condition to an action.";
    if (action.conditionId === source.id) return "That condition is already connected.";
    if (action.groupId) return choiceCanvasTargetIssue(groups, source.when, action.groupId);
  }

  function connect(link: Connection) {
    if (connectionIssue(link)) return;
    const condition = graph.conditions.find(({ id }) => id === link.target);
    const group = groups.find(({ id }) => canvasGroupId(id) === link.source);
    const choice = group?.choices.find(({ id }) => canvasAnswerHandle(id) === link.sourceHandle);
    if (condition && group && choice) {
      saveCondition({
        ...condition,
        when: {
          ...condition.when,
          conditions: [
            ...condition.when.conditions,
            { groupId: group.id, choiceId: choice.id, operator: "selected" },
          ],
        },
      });
    } else {
      publish({
        ...graph,
        actions: graph.actions.map((action) =>
          action.id === link.target ? { ...action, conditionId: link.source } : action,
        ),
      });
    }
    linkCompleted.current = true;
    setMessage("Connected.");
    feedback("selection");
  }

  function disconnect(links: CanvasLink[]) {
    if (blocked || !links.length) return;
    publish({
      conditions: graph.conditions.map((condition) => ({
        ...condition,
        when: {
          ...condition.when,
          conditions: condition.when.conditions.filter(
            ({ groupId, choiceId }) =>
              !links.some(
                (link) =>
                  link.data?.answer &&
                  link.target === condition.id &&
                  link.source === canvasGroupId(groupId) &&
                  link.sourceHandle === canvasAnswerHandle(choiceId),
              ),
          ),
        },
      })),
      actions: graph.actions.map((action) =>
        links.some((link) => !link.data?.answer && link.target === action.id)
          ? { ...action, conditionId: undefined }
          : action,
      ),
    });
    setSelectedEdges(new Set());
    setMessage("Connection removed.");
    feedback("selection");
  }

  function onNodesChange(changes: NodeChangeset<MenuCanvasNode>) {
    const selections = changes.getByType("select");
    if (selections.length) setSelectedNodes((previous) => updateSelection(previous, selections));
    const moved = changes
      .getByType("position")
      .flatMap(({ id, position }) => (position ? [[id, position] as const] : []));
    if (moved.length && !blocked)
      setPositions((previous) => ({ ...previous, ...Object.fromEntries(moved) }));
  }

  function onEdgesChange(changes: EdgeChangeset<CanvasLink>) {
    const removed = changes.getByType("remove");
    const selected = changes.getByType("select");
    if (removed.length)
      disconnect(edges.filter((edge) => removed.some(({ id }) => id === edge.id)));
    else if (selected.length) setSelectedEdges((previous) => updateSelection(previous, selected));
  }

  function removeChoice(group: BusinessOptionGroup, id: string) {
    if (
      graph.conditions.some(({ when }) =>
        when.conditions.some((answer) => answer.groupId === group.id && answer.choiceId === id),
      )
    ) {
      setMessage("Disconnect this answer before removing it.");
      feedback("error");
      return;
    }
    publish(
      {
        ...graph,
        actions: graph.actions.map((action) =>
          action.groupId === group.id
            ? { ...action, changes: action.changes.filter(({ choiceId }) => choiceId !== id) }
            : action,
        ),
      },
      groups.map((entry) => {
        if (entry.id === group.id)
          return {
            ...entry,
            choices: entry.choices.filter((choice) => choice.id !== id),
            defaultChoiceId: entry.defaultChoiceId === id ? undefined : entry.defaultChoiceId,
            follows: entry.follows && {
              ...entry.follows,
              rules: entry.follows.rules.map((rule) => ({
                ...rule,
                overrides: rule.overrides.filter(({ choiceId }) => choiceId !== id),
              })),
            },
          };
        if (entry.follows?.groupId === group.id)
          return {
            ...entry,
            follows: {
              ...entry.follows,
              rules: entry.follows.rules.filter(({ choiceId }) => choiceId !== id),
            },
          };
        return entry;
      }),
    );
  }

  function removeStep(id: string) {
    if (blocked) return;
    const group = groups.find((entry) => canvasGroupId(entry.id) === id);
    if (
      group &&
      (groups.some((entry) => businessOptionDependencies(entry).has(group.id)) ||
        graph.conditions.some(({ when }) =>
          when.conditions.some(({ groupId }) => groupId === group.id),
        ))
    ) {
      setMessage("Disconnect the group's answers before removing it.");
      feedback("error");
      return;
    }
    publish(
      {
        conditions: graph.conditions.filter((condition) => condition.id !== id),
        actions: graph.actions
          .filter((action) => action.id !== id)
          .map((action) => {
            if (action.conditionId === id) return { ...action, conditionId: undefined };
            if (group && action.groupId === group.id)
              return { ...action, groupId: undefined, changes: [] };
            return action;
          }),
      },
      groups.filter((entry) => entry !== group),
    );
    setPanel(undefined);
    setSelectedNodes(new Set());
    setSelectedEdges(new Set());
    setMessage("Card deleted.");
    feedback("selection");
  }

  function moveAction(action: CanvasAction, direction: -1 | 1) {
    const siblings = graph.actions.filter(
      (entry) => entry.kind === "choices" && entry.groupId === action.groupId,
    );
    const neighbor = siblings[siblings.indexOf(action) + direction];
    if (!neighbor) return;
    publish({
      ...graph,
      actions: graph.actions.map((entry) =>
        entry === action ? neighbor : entry === neighbor ? action : entry,
      ),
    });
    feedback("selection");
  }

  function orderIssue(next: BusinessOptionGroup[]) {
    const existing = businessOptionGroupOrderIssue(next);
    if (existing) return existing;
    for (const action of graph.actions) {
      const condition = graph.conditions.find(({ id }) => id === action.conditionId);
      if (condition && action.groupId) {
        const issue = choiceCanvasTargetIssue(next, condition.when, action.groupId);
        if (issue) return issue;
      }
    }
  }

  function toolbarButton(kind: CanvasStep, disabled: boolean) {
    return (
      <Button
        type="button"
        variant={kind === "group" ? "tonal" : "text"}
        draggable={!disabled && !blocked}
        disabled={disabled || blocked}
        className={styles.addButton}
        aria-label={`Add ${canvasStep[kind].label.toLowerCase()}`}
        onClick={() => addStep(kind)}
        onDragStart={(event) => {
          event.dataTransfer.setData(dragData, kind);
          event.dataTransfer.effectAllowed = "copy";
        }}
      >
        <Icon name={kind === "group" ? "add" : canvasStep[kind].icon} aria-hidden="true" />{" "}
        <span className={styles.desktopWord}>{canvasStep[kind].label}</span>
        <span className={styles.mobileWord}>{compactStepLabel[kind]}</span>
      </Button>
    );
  }

  const editTitle = editingId ? nodes.find(({ id }) => id === editingId)?.data.title : undefined;
  const actionIssue =
    editingAction &&
    (() => {
      const index = groups.findIndex(({ id }) => id === editingAction.groupId);
      if (editingAction.kind === "showGroup") return errors[`group-${index}-visibility`];
      const at = groups[index]?.choiceRules?.findIndex(({ id }) => id === editingAction.ruleId);
      return errors[`group-${index}-rule-${at}`] ?? errors[`group-${index}-rule-${at}-when`];
    })();
  const issue = (editingId ? compiled.issueByNode.get(editingId) : undefined) ?? actionIssue;
  const pickedEdge =
    selectedEdges.size === 1 ? edges.find(({ id }) => selectedEdges.has(id)) : undefined;
  useEffect(() => {
    if (!showPreview && (desktop || !panel) && restorePreviewFocus.current) {
      restorePreviewFocus.current = false;
      previewButton.current?.focus({ preventScroll: true });
    }
  }, [desktop, panel, showPreview]);

  const openOrder = () => {
    setPanel({ kind: "order" });
    setSelectedNodes(new Set());
    setSelectedEdges(new Set());
    setMessage("");
    requestAnimationFrame(() => panelTitle.current?.focus({ preventScroll: true }));
    feedback("selection");
  };

  return (
    <section className={styles.workspace} aria-label="Customer choices canvas">
      <div
        className={styles.body}
        data-panel={panel?.kind ?? (showPreview ? "preview" : undefined)}
      >
        <ResizablePanelGroup
          className={styles.splitLayout}
          onLayoutChanged={(layout, { isUserInteraction }) => {
            if (!desktop || !isUserInteraction) return;
            if (layout.inspector !== undefined) setInspectorSize(`${layout.inspector}%`);
            if (layout.preview !== undefined) setPreviewSize(`${layout.preview}%`);
            feedback("selection");
          }}
        >
          {panel && (
            <>
              <ResizablePanel
                id="inspector"
                className={styles.inspectorTrack}
                defaultSize={inspectorSize}
                minSize={desktop ? "20rem" : 0}
                maxSize="50%"
              >
                <aside
                  className={styles.inspector}
                  aria-labelledby="menu-canvas-inspector-title"
                  key={editingId ?? panel.kind}
                >
                  <header className={styles.inspectorHeader}>
                    <h2 ref={panelTitle} id="menu-canvas-inspector-title" tabIndex={-1}>
                      {panel.kind === "order" ? "Guest order" : (editTitle ?? "Node settings")}
                    </h2>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Close sidebar"
                      title="Close sidebar"
                      onClick={() => {
                        setPanel(undefined);
                        setSelectedNodes(new Set());
                      }}
                    >
                      <Icon name="left_panel_close" aria-hidden="true" />
                    </Button>
                  </header>
                  <div className={styles.inspectorBody}>
                    {issue && (
                      <p className={styles.inspectorIssue} role="status">
                        {issue}
                      </p>
                    )}
                    {editingGroup && (
                      <BusinessMenuGroupFields
                        group={editingGroup}
                        index={editingGroupIndex}
                        groups={groups}
                        currency={currency}
                        errors={errors}
                        onUpdate={(patch) =>
                          publish(
                            graph,
                            groups.map((group) =>
                              group === editingGroup ? { ...group, ...patch } : group,
                            ),
                          )
                        }
                        onRemoveChoice={(id) => removeChoice(editingGroup, id)}
                        onRemove={() => removeStep(editingId!)}
                      />
                    )}
                    {editingCondition && (
                      <CanvasConditionFields
                        condition={editingCondition}
                        groups={groups}
                        actions={graph.actions}
                        onChange={saveCondition}
                        onAddAction={() => addStep("action", undefined, editingCondition.id)}
                        onRemove={() => removeStep(editingCondition.id)}
                        canAddAction={graph.actions.length < maxActions}
                      />
                    )}
                    {editingAction && (
                      <CanvasActionFields
                        action={editingAction}
                        conditions={graph.conditions}
                        groups={groups}
                        actions={graph.actions}
                        onChange={saveAction}
                        onRemove={() => removeStep(editingAction.id)}
                        onMove={(direction) => moveAction(editingAction, direction)}
                        currency={currency}
                        errors={errors}
                      />
                    )}
                    {panel.kind === "order" && (
                      <BusinessMenuChoiceOrder
                        kind="groups"
                        items={groups}
                        label={groupName}
                        checkOrder={orderIssue}
                        onChange={(next) => publish(graph, next)}
                      />
                    )}
                  </div>
                </aside>
              </ResizablePanel>
              <ResizableHandle
                withHandle
                className={styles.inspectorHandle}
                aria-label="Resize settings sidebar"
              />
            </>
          )}
          <ResizablePanel id="canvas" minSize={desktop ? "24%" : 0}>
            <div
              ref={stage}
              className={styles.stage}
              data-panning={panKeyHeld || undefined}
              data-connecting={connectingByTap || undefined}
              onDrop={onDrop}
              onDragOver={(event) => {
                if (blocked || !event.dataTransfer.types.includes(dragData)) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
              }}
            >
              <div
                className={styles.toolbar}
                role="group"
                aria-label="Canvas tools"
                hidden={!!panel && !desktop}
              >
                {groups.length > 1 && (
                  <Button
                    type="button"
                    variant="elevated"
                    size="icon"
                    aria-label="Guest order"
                    title="Guest order"
                    aria-expanded={panel?.kind === "order"}
                    onClick={openOrder}
                  >
                    <Icon name="sort" aria-hidden="true" />
                  </Button>
                )}
                {!showPreview && (
                  <Button
                    ref={previewButton}
                    type="button"
                    size="icon"
                    variant="elevated"
                    aria-label="Guest preview"
                    title="Guest preview"
                    aria-expanded={false}
                    onClick={() => {
                      setPreviewOpen(true);
                      feedback("selection");
                      requestAnimationFrame(() =>
                        previewTitle.current?.focus({ preventScroll: true }),
                      );
                    }}
                  >
                    <Icon name="visibility" aria-hidden="true" />
                  </Button>
                )}
              </div>
              <ReactFlow<MenuCanvasNode, CanvasLink>
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                defaultViewport={openingViewport}
                minZoom={0.15}
                maxZoom={1.4}
                fitView={fitOnOpen}
                fitViewOptions={canvasFit(desktopCanvasTop)}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeDragStop={(_, _node, draggedNodes) => {
                  if (layoutKey)
                    saveCanvasLayout(layoutKey, graph, {
                      ...positions,
                      ...Object.fromEntries(draggedNodes.map(({ id, position }) => [id, position])),
                    });
                  feedback("selection");
                }}
                onPaneClick={() => {
                  setConnectingByTap(false);
                  setSelectedNodes(new Set());
                  setSelectedEdges(new Set());
                  setMessage("");
                }}
                onConnect={connect}
                connectOnClick
                isValidConnection={(link) => !connectionIssue(link)}
                onClickConnectStart={() => {
                  linkCompleted.current = false;
                  setConnectingByTap(true);
                  setMessage("Tap a node’s input to connect it.");
                  feedback("selection");
                }}
                onClickConnectEnd={() => {
                  setConnectingByTap(false);
                  if (!linkCompleted.current) {
                    setMessage("Connect an answer to a condition, or a condition to an action.");
                    feedback("error");
                  }
                }}
                onConnectEnd={(_, state) => {
                  if (state.isValid === false && state.toHandle && state.fromHandle) {
                    setMessage(
                      connectionIssue({
                        source: state.fromHandle.nodeId,
                        sourceHandle: state.fromHandle.id ?? null,
                        target: state.toHandle.nodeId,
                        targetHandle: state.toHandle.id ?? null,
                      }) ?? "Use the input on the left side of a node.",
                    );
                    feedback("error");
                  }
                }}
                connectionLineType={ConnectionLineType.SmoothStep}
                connectionDragThreshold={5}
                nodeDragThreshold={5}
                selectNodesOnDrag={false}
                connectionRadius={28}
                edgesReconnectable={false}
                nodesConnectable={!blocked}
                noDragClassName={styles.nodeEdit}
                selectionOnDrag
                selectionMode={SelectionMode.Partial}
                panOnDrag={[1]}
                panActivationKeyCode={panKey}
                zoomOnScroll={false}
                zoomActivationKeyCode="Control"
                zoomOnDoubleClick={false}
                elevateEdgesOnSelect
                attributionPosition="bottom-left"
                aria-label="Menu choice diagram"
                ariaLabelConfig={{
                  "node.a11yDescription.default":
                    "Open the edit button for settings and connections. To move a node, select it and use the arrow keys.",
                  "node.a11yDescription.keyboardDisabled":
                    "Open the edit button for settings and connections.",
                }}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  gap={24}
                  size={1.2}
                  color="var(--menu-canvas-dot)"
                />
              </ReactFlow>
              <FloatingToolbar
                className={styles.stepDock}
                aria-label="Add canvas steps"
                onDragOver={(event) => event.stopPropagation()}
              >
                {toolbarButton("group", groups.length >= 8)}
                <Separator orientation="vertical" aria-hidden="true" />
                {toolbarButton(
                  "condition",
                  !groups.length || graph.conditions.length >= maxActions,
                )}
                <Separator orientation="vertical" aria-hidden="true" />
                {toolbarButton("action", !groups.length || graph.actions.length >= maxActions)}
              </FloatingToolbar>
              {nodes.length === 0 ? (
                <div className={styles.empty}>
                  <Empty className="p-4">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Icon name="link" aria-hidden="true" />
                      </EmptyMedia>
                      <EmptyTitle>Start with a choice group</EmptyTitle>
                      <EmptyDescription>
                        Add sizes, extras, or any other options guests can choose. Connect answers
                        to conditions when choices or prices depend on each other.
                      </EmptyDescription>
                    </EmptyHeader>
                    <Button type="button" disabled={blocked} onClick={() => addStep("group")}>
                      <Icon name="add" aria-hidden="true" /> Add a choice group
                    </Button>
                  </Empty>
                </div>
              ) : (
                <>
                  <div className={styles.canvasHint}>
                    {pickedEdge && !blocked ? (
                      <Button
                        type="button"
                        variant="tonal"
                        onClick={() => disconnect([pickedEdge])}
                      >
                        <Icon name="close" aria-hidden="true" /> Remove connection
                      </Button>
                    ) : (
                      <p role="status">
                        {message ||
                          (firstIssue ? "Finish the highlighted steps before saving." : "")}
                      </p>
                    )}
                  </div>
                  <div className={styles.zoom} role="group" aria-label="Canvas view">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Zoom out"
                      title="Zoom out"
                      onClick={() => void flow.zoomOut()}
                    >
                      <Icon name="remove" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Fit canvas"
                      title="Fit canvas"
                      onClick={() => void flow.fitView(canvasFit(canvasTop()))}
                    >
                      <Icon name="grid_view" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Zoom in"
                      title="Zoom in"
                      onClick={() => void flow.zoomIn()}
                    >
                      <Icon name="add" aria-hidden="true" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          </ResizablePanel>
          {showPreview && (
            <>
              <ResizableHandle
                withHandle
                className={styles.inspectorHandle}
                aria-label="Resize guest preview"
              />
              <ResizablePanel
                id="preview"
                className={styles.inspectorTrack}
                defaultSize={previewSize}
                minSize={desktop ? "20rem" : 0}
                maxSize="50%"
              >
                <aside className={styles.inspector} aria-labelledby="menu-canvas-preview-title">
                  <header className={styles.inspectorHeader}>
                    <h2 ref={previewTitle} id="menu-canvas-preview-title" tabIndex={-1}>
                      Guest preview
                    </h2>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Close guest preview"
                      title="Close guest preview"
                      onClick={() => {
                        restorePreviewFocus.current = true;
                        setPreviewOpen(false);
                      }}
                    >
                      <Icon name="left_panel_close" aria-hidden="true" className="-scale-x-100" />
                    </Button>
                  </header>
                  <div className={styles.inspectorBody}>
                    <BusinessMenuGuestPreview
                      name={itemName}
                      groups={compiled.groups}
                      startingPrice={startingPrice}
                      currency={currency}
                      result={result}
                      notice={notice}
                      resettable={Object.keys(selection).length > 0}
                      onSelect={selectPreview}
                      onReset={() => {
                        setSelection({});
                        setNotice("");
                        feedback("selection");
                      }}
                    />
                  </div>
                </aside>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>
    </section>
  );
}

export function BusinessMenuChoiceCanvas(props: Props) {
  return (
    <ReactFlowProvider>
      <UiCanvas {...props} />
    </ReactFlowProvider>
  );
}
