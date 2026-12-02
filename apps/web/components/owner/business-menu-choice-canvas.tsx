"use client";

import "@xyflow/react/base.css";

import {
  type DragEvent,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/m3e/alert-dialog";
import { Button } from "@workspace/ui/components/m3e/button";
import { ButtonGroup } from "@workspace/ui/components/m3e/button-group";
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
import { toast } from "@workspace/ui/components/m3e/sonner";
import { FloatingToolbar } from "@workspace/ui/components/m3e/toolbar";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";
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
  canvasActionLinkId,
  canvasAnswerHandle,
  canvasAnswerLinkId,
  type CanvasCondition,
  canvasGroupId,
  type ChoiceCanvas,
  type ChoiceCanvasSelection,
  choiceCanvasTargetIssue,
  compileChoiceCanvas,
  readChoiceCanvas,
  removeChoiceCanvasSelection,
} from "@/lib/business-choice-canvas";
import {
  type BusinessOptionGroup,
  businessOptionGroupOrderIssue,
  type BusinessOptionSelections,
  duplicateBusinessChoiceGroup,
  matchesVisibility,
  maxBusinessChoiceRules,
  maxBusinessOptionGroups,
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
import { BusinessMenuCanvasSelectionMenu } from "./business-menu-canvas-selection-menu";
import styles from "./business-menu-choice-canvas.module.css";
import { BusinessMenuChoiceOrder } from "./business-menu-choice-order";
import { BusinessMenuGroupFields, choiceName, groupName } from "./business-menu-group-fields";
import { BusinessMenuGuestPreview } from "./business-menu-guest-preview";

const nodeTypes = { menuStep: BusinessMenuCanvasNode };
const dragData = "application/x-menu-step";
const maxActions = maxBusinessOptionGroups * (maxBusinessChoiceRules + 1);
const historyLimit = 100;
const canvasFeedback = { id: "menu-choice-canvas" };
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
const nodeKeyboardHelp =
  "Press Enter to select a card. Use Control or Command plus A to select all. Use Delete to remove the selection. Use the arrow keys to move a selected card.";
const marker = {
  type: MarkerType.ArrowClosed,
  color: "var(--md-sys-color-outline)",
  width: 18,
  height: 18,
};
const activeMarker = { ...marker, color: "var(--md-sys-color-primary)" };

type CanvasLink = Edge;
type CanvasPanel = { kind: "edit"; id: string } | { kind: "order" };
type CanvasSnapshot = {
  groups: BusinessOptionGroup[];
  graph: ChoiceCanvas;
  positions: ReturnType<typeof readCanvasLayout>;
};
type CanvasHistory = { undo: CanvasSnapshot[]; redo: CanvasSnapshot[] };

const editableTarget =
  "input, textarea, select, [contenteditable], [role='textbox'], [role='combobox']";
const textField = "textarea, input:not([type='checkbox'], [type='radio']), [contenteditable]";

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
  hasDiscardAction?: boolean;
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
  hasDiscardAction,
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
  const [history, setHistory] = useState<CanvasHistory>({ undo: [], redo: [] });
  const changeField = useRef<Element | null>(null);
  const historyField = useRef<Element | null>(null);
  const draggingCards = useRef(false);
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
  const [picking, setPicking] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ChoiceCanvasSelection>();
  const [connectingByTap, setConnectingByTap] = useState(false);
  const [selection, setSelection] = useState<BusinessOptionSelections>({});
  const [previousErrors, setPreviousErrors] = useState<Record<string, string>>({});
  const [previousRequest, setPreviousRequest] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const panelTitle = useRef<HTMLHeadingElement>(null);
  const previewTitle = useRef<HTMLHeadingElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const cancelDelete = useRef<HTMLButtonElement>(null);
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
    if (!layoutKey) return;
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
    setPicking(false);
    setPanel({ kind: "edit", id });
    setSelectedNodes(new Set([id]));
    setSelectedEdges(new Set());
    requestAnimationFrame(() => panelTitle.current?.focus({ preventScroll: true }));
    feedback("selection");
  }

  function placeNode(
    kind: CanvasStep,
    id: string,
    data: Omit<
      MenuCanvasNode["data"],
      "kind" | "currency" | "onEdit" | "onRemove" | "issue" | "picking"
    >,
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
      ariaLabel: `${canvasStep[kind].label}, ${data.title}${selectedNodes.has(id) ? ", selected" : ""}${issue ? `. ${issue}` : ""}`,
      data: { ...data, kind, currency, picking, onEdit: openStep, onRemove: removeStep, issue },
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
          title: "When it applies",
          subtitle:
            condition.when.conditions.length > 1
              ? condition.when.match === "all"
                ? "All listed choices must match"
                : "Any listed choice can match"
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
                  : "Choice unavailable",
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
          title: group ? groupName(group, at) : "Choose a group to change",
          subtitle:
            action.kind === "showGroup"
              ? "Show this group when the condition matches"
              : action.changes.length
                ? undefined
                : "Show or hide choices, or change their prices",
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
  const [initialNodes] = useState(nodes);

  useEffect(() => {
    if (nodes === initialNodes) return;
    // React Flow owns live movement and measurements. Carry both forward when
    // applying editor changes so cards and their connections stay initialized.
    flow.setNodes((currentNodes) => {
      const currentById = new Map(currentNodes.map((node) => [node.id, node]));
      return nodes.map((node) => {
        const current = currentById.get(node.id);
        return current
          ? {
              ...node,
              measured: current.measured,
              dragging: current.dragging,
              position: current.dragging ? current.position : node.position,
            }
          : node;
      });
    });
  });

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
      ariaLabel: `${answer ? "Choice to condition" : "Condition to action"}${selectedEdges.has(id) ? ", selected" : ""}`,
      selected: selectedEdges.has(id),
      deletable: false,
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
          canvasAnswerLinkId(groupId, choiceId, id),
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
        ? [
            makeEdge(
              canvasActionLinkId(id),
              conditionId,
              id,
              "out",
              false,
              matched.has(conditionId),
            ),
          ]
        : [],
    ),
  ];

  function recordHistory(field: Element | null = null) {
    const coalesce = field !== null && field === historyField.current;
    historyField.current = field;
    if (coalesce) return;
    setHistory(({ undo }) => ({
      undo: [...undo.slice(1 - historyLimit), { groups, graph, positions }],
      redo: [],
    }));
  }

  function applyDraft(next: ChoiceCanvas, source: BusinessOptionGroup[]) {
    const { groups: nextGroups, issueByNode } = compileChoiceCanvas(
      source,
      next,
      maxBusinessChoiceRules,
    );
    setGraph(next);
    onChange(nextGroups, next, issueByNode.values().next().value);
  }

  function publish(next: ChoiceCanvas, source = groups, nextPositions = positions) {
    const sameDraft =
      (next === graph || JSON.stringify(next) === JSON.stringify(graph)) &&
      (source === groups || JSON.stringify(source) === JSON.stringify(groups));
    if (sameDraft && nextPositions === positions) return;
    recordHistory(changeField.current);
    if (!sameDraft) applyDraft(next, source);
    if (nextPositions !== positions) setPositions(nextPositions);
  }

  function stepHistory(direction: "undo" | "redo") {
    if (blocked || pendingDelete || draggingCards.current) return;
    const snapshot = history[direction].at(-1);
    if (!snapshot) return;
    historyField.current = null;
    const current = { groups, graph, positions };
    setHistory(
      direction === "undo"
        ? { undo: history.undo.slice(0, -1), redo: [...history.redo, current] }
        : { undo: [...history.undo, current], redo: history.redo.slice(0, -1) },
    );

    if (snapshot.graph !== graph || snapshot.groups !== groups) {
      applyDraft(snapshot.graph, snapshot.groups);
    }
    setPositions(snapshot.positions);
    const restoredKey = canvasLayoutKey(snapshot.groups);
    if (restoredKey) saveCanvasLayout(restoredKey, snapshot.graph, snapshot.positions);

    const keepInspector =
      editingId &&
      (snapshot.groups.some(({ id }) => canvasGroupId(id) === editingId) ||
        snapshot.graph.conditions.some(({ id }) => id === editingId) ||
        snapshot.graph.actions.some(({ id }) => id === editingId));
    if ((editingId && !keepInspector) || (panel?.kind === "order" && snapshot.groups.length < 2)) {
      setPanel(undefined);
      requestAnimationFrame(() => stage.current?.focus({ preventScroll: true }));
    }
    setSelectedNodes(new Set(keepInspector ? [editingId] : []));
    setSelectedEdges(new Set());
    setPicking(false);
    toast.info(direction === "undo" ? "Change undone." : "Change redone.", canvasFeedback);
    feedback("selection");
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
    if (removed.length)
      toast.info(`Removed ${removed.join(", ")} for this combination.`, canvasFeedback);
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
      (kind === "group" && groups.length >= maxBusinessOptionGroups) ||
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
    const nextPositions = position ? { ...positions, [id]: position } : positions;
    if (kind === "group") {
      publish(
        graph,
        [
          ...groups,
          {
            id: key,
            name: "",
            required: false,
            multiple: true,
            choices: [{ id: crypto.randomUUID(), label: "", price: "0" }],
          },
        ],
        nextPositions,
      );
    } else if (kind === "condition") {
      publish(
        {
          ...graph,
          conditions: [...graph.conditions, { id, when: { match: "all", conditions: [] } }],
        },
        groups,
        nextPositions,
      );
    } else {
      publish(
        {
          ...graph,
          actions: [
            ...graph.actions,
            { id, ruleId: key, conditionId, kind: "choices", changes: [] },
          ],
        },
        groups,
        nextPositions,
      );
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
      if (!group || !choice) return "Connect a choice to this condition.";
      const inputs = condition.when.conditions;
      if (inputs.some(({ choiceId }) => choiceId === choice.id))
        return "That choice is already connected.";
      if (inputs.length >= 12) return "One condition can use up to 12 choices.";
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
    if (!action || !source) return "Connect a choice to a condition, or a condition to an action.";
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
    toast.success("Connected.", canvasFeedback);
    feedback("selection");
  }

  function onNodesChange(changes: NodeChangeset<MenuCanvasNode>) {
    const selections = changes.getByType("select");
    if (!picking && selections.length)
      setSelectedNodes((previous) => updateSelection(previous, selections));
    const movement = changes.getByType("position");
    if (!movement.length) return;
    draggingCards.current = movement.some(({ dragging }) => dragging === true);
    if (blocked || draggingCards.current) return;
    const moved = movement.flatMap(({ id, position }) => {
      const previous = positions[id] ?? nodes.find((node) => node.id === id)?.position;
      return position && previous && (position.x !== previous.x || position.y !== previous.y)
        ? [[id, position] as const]
        : [];
    });
    if (!moved.length) return;
    recordHistory();
    setPositions((previous) => ({ ...previous, ...Object.fromEntries(moved) }));
  }

  function onEdgesChange(changes: EdgeChangeset<CanvasLink>) {
    const selected = changes.getByType("select");
    if (!picking && selected.length)
      setSelectedEdges((previous) => updateSelection(previous, selected));
  }

  function removeChoice(group: BusinessOptionGroup, id: string) {
    if (
      graph.conditions.some(({ when }) =>
        when.conditions.some((answer) => answer.groupId === group.id && answer.choiceId === id),
      )
    ) {
      toast.error("Remove this choice from its conditions before deleting it.", canvasFeedback);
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

  function clearSelection() {
    setSelectedNodes(new Set());
    setSelectedEdges(new Set());
    setPicking(false);
  }

  function selectAll() {
    setSelectedNodes(new Set(nodes.map(({ id }) => id)));
    setSelectedEdges(new Set(edges.map(({ id }) => id)));
    feedback("selection");
  }

  function togglePicked(id: string, kind: "node" | "edge") {
    const setSelected = kind === "node" ? setSelectedNodes : setSelectedEdges;
    setSelected((previous) => updateSelection(previous, [{ id, selected: !previous.has(id) }]));
    feedback("selection");
  }

  function fitSelection() {
    const ids = new Set(selectedNodes);
    for (const { id, source, target } of edges) {
      if (!selectedEdges.has(id)) continue;
      ids.add(source);
      ids.add(target);
    }
    void flow.fitView({ ...canvasFit(canvasTop()), nodes: Array.from(ids, (id) => ({ id })) });
    feedback("selection");
  }

  function duplicateGroup(source: BusinessOptionGroup) {
    if (blocked || pendingDelete || draggingCards.current) return;
    const duplicate = duplicateBusinessChoiceGroup(source, groups);
    if (!duplicate) return;

    const id = canvasGroupId(duplicate.id);
    const bounds = flow.getNodesBounds(nodes.map((node) => node.id));
    const position = {
      x: columnStart.group,
      y: Math.max(groupY(groups.length), bounds.y + bounds.height + 32),
    };
    publish(graph, [...groups, duplicate], { ...positions, [id]: position });
    openStep(id);
    requestAnimationFrame(() => reveal(position));

    const usesRules =
      source.follows ||
      source.visibility ||
      source.choiceRules?.length ||
      groups.some(({ follows }) => follows?.groupId === source.id) ||
      graph.actions.some(({ groupId }) => groupId === source.id) ||
      graph.conditions.some(({ when }) =>
        when.conditions.some(({ groupId }) => groupId === source.id),
      );
    if (usesRules)
      toast.info("Choice group duplicated. Rules stay with the original group.", canvasFeedback);
    else toast.success("Choice group duplicated.", canvasFeedback);
  }

  function deleteSelection(target: ChoiceCanvasSelection, confirmed = false) {
    if (blocked || (!target.nodeIds.size && !target.edgeIds.size)) return;
    const next = removeChoiceCanvasSelection(groups, graph, target);
    if (next.issue !== undefined) {
      toast.error(next.issue, canvasFeedback);
      feedback("error");
      return;
    }
    if (!confirmed && (target.nodeIds.size || target.edgeIds.size > 1)) {
      setPendingDelete(target);
      feedback("tap");
      return;
    }
    const nextPositions = target.nodeIds.size
      ? Object.fromEntries(Object.entries(positions).filter(([id]) => !target.nodeIds.has(id)))
      : positions;
    publish(next.graph, next.groups, nextPositions);
    if (editingId && target.nodeIds.has(editingId)) setPanel(undefined);
    clearSelection();
    toast.success(
      target.nodeIds.size ? "Selected cards deleted." : "Selected connections removed.",
      canvasFeedback,
    );
    feedback("success");
  }

  function removeStep(id: string) {
    deleteSelection({ nodeIds: new Set([id]), edgeIds: new Set() });
  }

  function onCanvasKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target;
    if (
      blocked ||
      pendingDelete ||
      !(target instanceof Element) ||
      !event.currentTarget.contains(target) ||
      target.closest(editableTarget)
    )
      return;

    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "a") {
      if (!nodes.length) return;
      event.preventDefault();
      if (!event.repeat) selectAll();
    } else if (event.key === "Delete" && selectedCount) {
      event.preventDefault();
      if (!event.repeat) deleteSelection({ nodeIds: selectedNodes, edgeIds: selectedEdges });
    } else if (event.key === "Escape" && (selectedCount || picking) && !connectingByTap) {
      event.preventDefault();
      event.stopPropagation();
      clearSelection();
    } else if (picking && (event.key === "Enter" || event.key === " ")) {
      const id = target.getAttribute("data-id");
      if (!id) return;
      const kind = target.matches(".react-flow__node")
        ? "node"
        : target.matches(".react-flow__edge")
          ? "edge"
          : undefined;
      if (!kind) return;
      event.preventDefault();
      if (!event.repeat) togglePicked(id, kind);
    }
  }

  function onHistoryKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      !(event.ctrlKey || event.metaKey) ||
      event.altKey ||
      blocked ||
      pendingDelete ||
      !(event.target instanceof Element) ||
      !event.currentTarget.contains(event.target) ||
      event.target.closest(editableTarget)
    )
      return;

    const key = event.key.toLowerCase();
    const direction =
      key === "z"
        ? event.shiftKey
          ? "redo"
          : "undo"
        : key === "y" && !event.shiftKey
          ? "redo"
          : undefined;
    if (!direction) return;
    event.preventDefault();
    if (!event.repeat) stepHistory(direction);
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
  const selectedCount = selectedNodes.size + selectedEdges.size;
  const editSelectionId = selectedCount === 1 ? selectedNodes.values().next().value : undefined;
  const selectedGroup =
    editSelectionId && groups.find(({ id }) => canvasGroupId(id) === editSelectionId);
  function duplicateIssue(group: BusinessOptionGroup) {
    if (groups.length >= maxBusinessOptionGroups)
      return `This item already has the maximum of ${maxBusinessOptionGroups} groups.`;
    if (group.priceMode === "replace") return "Only one group can set the full item price.";
  }
  const editingDuplicateIssue = editingGroup && duplicateIssue(editingGroup);
  const pickedEdge = selectedCount === 1 ? selectedEdges.values().next().value : undefined;
  useEffect(() => {
    if (!showPreview && (desktop || !panel) && restorePreviewFocus.current) {
      restorePreviewFocus.current = false;
      previewButton.current?.focus({ preventScroll: true });
    }
  }, [desktop, panel, showPreview]);

  const openOrder = () => {
    setPanel({ kind: "order" });
    clearSelection();
    requestAnimationFrame(() => panelTitle.current?.focus({ preventScroll: true }));
    feedback("selection");
  };

  const historyControls = (
    <ButtonGroup aria-label="Canvas edit history">
      <IconTooltip
        icon="undo"
        label="Undo (Ctrl/⌘+Z)"
        render={
          <Button
            type="button"
            size="icon"
            variant="elevated"
            aria-label="Undo canvas edit"
            aria-keyshortcuts="Control+Z Meta+Z"
            disabled={blocked || !history.undo.length}
            onClick={() => stepHistory("undo")}
          >
            <Icon name="undo" aria-hidden="true" />
          </Button>
        }
      />
      <IconTooltip
        icon="rotate_right"
        label="Redo (Ctrl/⌘+Shift+Z or Ctrl/⌘+Y)"
        render={
          <Button
            type="button"
            size="icon"
            variant="elevated"
            aria-label="Redo canvas edit"
            aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y Meta+Y"
            disabled={blocked || !history.redo.length}
            onClick={() => stepHistory("redo")}
          >
            <Icon name="undo" className="-scale-x-100" aria-hidden="true" />
          </Button>
        }
      />
    </ButtonGroup>
  );

  return (
    <section
      className={styles.workspace}
      aria-label="Customer choices canvas"
      onKeyDown={onHistoryKeyDown}
      onChangeCapture={(event) => {
        const { target } = event;
        changeField.current =
          target instanceof Element && target.matches(textField) ? target : null;
      }}
      onChange={() => {
        changeField.current = null;
      }}
      onBlurCapture={(event) => {
        if (event.target === historyField.current) historyField.current = null;
        changeField.current = null;
      }}
    >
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
                    <Typography
                      as="h2"
                      variant="S1"
                      ref={panelTitle}
                      id="menu-canvas-inspector-title"
                      tabIndex={-1}
                    >
                      {panel.kind === "order"
                        ? "Choice group order"
                        : (editTitle ?? "Card settings")}
                    </Typography>
                    {!desktop && historyControls}
                    <IconTooltip
                      icon="close"
                      label="Close settings"
                      render={
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Close settings"
                          onClick={() => {
                            setPanel(undefined);
                            setSelectedNodes(new Set());
                          }}
                        >
                          <Icon name="left_panel_close" aria-hidden="true" />
                        </Button>
                      }
                    />
                  </header>
                  <div className={styles.inspectorBody}>
                    {issue && (
                      <Typography className={styles.inspectorIssue} role="status">
                        {issue}
                      </Typography>
                    )}
                    {editingGroup && (
                      <>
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
                        <div className="grid justify-items-start gap-1">
                          <Button
                            type="button"
                            variant="text"
                            disabled={blocked || !!editingDuplicateIssue}
                            onClick={() => duplicateGroup(editingGroup)}
                          >
                            Duplicate choice group
                          </Button>
                          {editingDuplicateIssue && (
                            <Typography variant="Caption" tone="muted">
                              {editingDuplicateIssue}
                            </Typography>
                          )}
                        </div>
                      </>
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
              role="group"
              tabIndex={0}
              aria-label="Customer choices diagram"
              aria-keyshortcuts="Control+A Meta+A Delete Escape"
              data-panning={panKeyHeld || undefined}
              data-picking={picking || undefined}
              data-connecting={connectingByTap || undefined}
              onKeyDown={onCanvasKeyDown}
              onDrop={onDrop}
              onDragOver={(event) => {
                if (blocked || !event.dataTransfer.types.includes(dragData)) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
              }}
            >
              <div
                className={styles.historyTools}
                data-with-discard={hasDiscardAction || undefined}
                hidden={!!panel && !desktop}
              >
                {historyControls}
              </div>
              <div
                className={styles.toolbar}
                role="group"
                aria-label="Canvas tools"
                hidden={!!panel && !desktop}
              >
                {nodes.length > 0 && (
                  <BusinessMenuCanvasSelectionMenu
                    count={selectedCount}
                    allSelected={selectedCount === nodes.length + edges.length}
                    canEdit={editSelectionId !== undefined}
                    duplicateIssue={selectedGroup ? duplicateIssue(selectedGroup) : undefined}
                    picking={picking}
                    blocked={blocked}
                    onPick={(enabled) => {
                      setPicking(enabled);
                      if (enabled)
                        toast.info(
                          "Select cards or connections. Select them again to clear them.",
                          canvasFeedback,
                        );
                      feedback("selection");
                    }}
                    onSelectAll={selectAll}
                    onClear={() => {
                      clearSelection();
                      feedback("selection");
                    }}
                    onEdit={() => {
                      if (editSelectionId) openStep(editSelectionId);
                    }}
                    onDuplicate={selectedGroup ? () => duplicateGroup(selectedGroup) : undefined}
                    onFit={fitSelection}
                    onDelete={() =>
                      deleteSelection({ nodeIds: selectedNodes, edgeIds: selectedEdges })
                    }
                  />
                )}
                {groups.length > 1 && (
                  <IconTooltip
                    icon="sort"
                    label="Change the order guests see choice groups"
                    render={
                      <Button
                        type="button"
                        variant="elevated"
                        size="icon"
                        aria-label="Choice group order"
                        aria-expanded={panel?.kind === "order"}
                        onClick={openOrder}
                      >
                        <Icon name="sort" aria-hidden="true" />
                      </Button>
                    }
                  />
                )}
                {!showPreview && (
                  <IconTooltip
                    icon="visibility"
                    label="Guest preview"
                    render={
                      <Button
                        ref={previewButton}
                        type="button"
                        size="icon"
                        variant="elevated"
                        aria-label="Guest preview"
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
                    }
                  />
                )}
              </div>
              <ReactFlow<MenuCanvasNode, CanvasLink>
                defaultNodes={initialNodes}
                edges={edges}
                nodeTypes={nodeTypes}
                defaultViewport={openingViewport}
                minZoom={0.15}
                maxZoom={1.4}
                fitView={fitOnOpen}
                fitViewOptions={canvasFit(desktopCanvasTop)}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                deleteKeyCode={null}
                elementsSelectable={!picking}
                onNodeClick={picking ? (_, { id }) => togglePicked(id, "node") : undefined}
                onEdgeClick={picking ? (_, { id }) => togglePicked(id, "edge") : undefined}
                onNodeDragStop={(_, _node, draggedNodes) => {
                  if (layoutKey)
                    saveCanvasLayout(layoutKey, graph, {
                      ...positions,
                      ...Object.fromEntries(draggedNodes.map(({ id, position }) => [id, position])),
                    });
                  feedback("selection");
                }}
                onPaneClick={() => {
                  stage.current?.focus({ preventScroll: true });
                  setConnectingByTap(false);
                  if (!picking) clearSelection();
                }}
                onConnect={connect}
                connectOnClick
                isValidConnection={(link) => !connectionIssue(link)}
                onClickConnectStart={() => {
                  linkCompleted.current = false;
                  setConnectingByTap(true);
                  toast.info("Choose where the connection should end.", canvasFeedback);
                  feedback("selection");
                }}
                onClickConnectEnd={() => {
                  setConnectingByTap(false);
                  if (!linkCompleted.current) {
                    toast.error(
                      "Connect a choice to a condition, or a condition to an action.",
                      canvasFeedback,
                    );
                    feedback("error");
                  }
                }}
                onConnectEnd={(_, state) => {
                  if (state.isValid === false && state.toHandle && state.fromHandle) {
                    toast.error(
                      connectionIssue({
                        source: state.fromHandle.nodeId,
                        sourceHandle: state.fromHandle.id ?? null,
                        target: state.toHandle.nodeId,
                        targetHandle: state.toHandle.id ?? null,
                      }) ?? "Connect to the left side of a condition or action card.",
                      canvasFeedback,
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
                selectionOnDrag={!picking}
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
                  "node.a11yDescription.default": nodeKeyboardHelp,
                  "node.a11yDescription.keyboardDisabled": nodeKeyboardHelp,
                  "edge.a11yDescription.default":
                    "Press Enter to select this connection. Use Delete to remove the selection.",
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
                aria-label="Add to customer choices"
                onDragOver={(event) => event.stopPropagation()}
              >
                {toolbarButton("group", groups.length >= maxBusinessOptionGroups)}
                <Separator orientation="vertical" aria-hidden="true" />
                {toolbarButton(
                  "condition",
                  !groups.length || graph.conditions.length >= maxActions,
                )}
                <Separator orientation="vertical" aria-hidden="true" />
                {toolbarButton("action", !groups.length || graph.actions.length >= maxActions)}
              </FloatingToolbar>
              {pickedEdge && !blocked && !picking && (
                <div className={styles.connectionAction}>
                  <Button
                    type="button"
                    variant="tonal"
                    onClick={() =>
                      deleteSelection({ nodeIds: new Set(), edgeIds: new Set([pickedEdge]) })
                    }
                  >
                    <Icon name="close" aria-hidden="true" /> Remove connection
                  </Button>
                </div>
              )}
              {nodes.length === 0 ? (
                <div className={styles.empty}>
                  <Empty className="p-4">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Icon name="list" aria-hidden="true" />
                      </EmptyMedia>
                      <EmptyTitle>Add sizes, toppings, or extras</EmptyTitle>
                      <EmptyDescription>
                        You can skip this tab for items without choices.
                      </EmptyDescription>
                    </EmptyHeader>
                    <Button type="button" disabled={blocked} onClick={() => addStep("group")}>
                      <Icon name="add" aria-hidden="true" /> Add a choice group
                    </Button>
                  </Empty>
                </div>
              ) : (
                <div className={styles.zoom} role="group" aria-label="Canvas view">
                  <IconTooltip
                    icon="remove"
                    label="Zoom out"
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Zoom out"
                        onClick={() => void flow.zoomOut()}
                      >
                        <Icon name="remove" aria-hidden="true" />
                      </Button>
                    }
                  />
                  <IconTooltip
                    icon="grid_view"
                    label="Show all cards"
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Show all cards"
                        onClick={() => void flow.fitView(canvasFit(canvasTop()))}
                      >
                        <Icon name="grid_view" aria-hidden="true" />
                      </Button>
                    }
                  />
                  <IconTooltip
                    icon="add"
                    label="Zoom in"
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Zoom in"
                        onClick={() => void flow.zoomIn()}
                      >
                        <Icon name="add" aria-hidden="true" />
                      </Button>
                    }
                  />
                </div>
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
                    <Typography
                      as="h2"
                      variant="S1"
                      ref={previewTitle}
                      id="menu-canvas-preview-title"
                      tabIndex={-1}
                    >
                      Guest preview
                    </Typography>
                    <IconTooltip
                      icon="close"
                      label="Close guest preview"
                      render={
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Close guest preview"
                          onClick={() => {
                            restorePreviewFocus.current = true;
                            setPreviewOpen(false);
                          }}
                        >
                          <Icon
                            name="left_panel_close"
                            aria-hidden="true"
                            className="-scale-x-100"
                          />
                        </Button>
                      }
                    />
                  </header>
                  <div className={styles.inspectorBody}>
                    <BusinessMenuGuestPreview
                      name={itemName}
                      groups={compiled.groups}
                      startingPrice={startingPrice}
                      currency={currency}
                      result={result}
                      resettable={Object.keys(selection).length > 0}
                      onSelect={selectPreview}
                      onReset={() => {
                        setSelection({});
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
      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(undefined);
        }}
      >
        {pendingDelete && (
          <AlertDialogContent initialFocus={cancelDelete} finalFocus={stage}>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {pendingDelete.nodeIds.size
                  ? "Delete selected cards?"
                  : "Remove selected connections?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {pendingDelete.nodeIds.size
                  ? `This removes ${pendingDelete.nodeIds.size === 1 ? "one card" : `${pendingDelete.nodeIds.size} cards`} and any attached or selected connections. Review any remaining rules before saving.`
                  : `This removes ${pendingDelete.edgeIds.size} connections from this item draft. Review any remaining rules before saving.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel ref={cancelDelete}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                disabled={blocked}
                onClick={() => {
                  deleteSelection(pendingDelete, true);
                  setPendingDelete(undefined);
                }}
              >
                {pendingDelete.nodeIds.size ? "Delete cards" : "Remove connections"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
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
