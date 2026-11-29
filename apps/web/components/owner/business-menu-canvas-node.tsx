"use client";

import { useEffect } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Handle, type Node, type NodeProps, Position, useUpdateNodeInternals } from "@xyflow/react";

import { canvasAnswerHandle } from "@/lib/business-choice-canvas";

import styles from "./business-menu-choice-canvas.module.css";
import { BusinessMoneyValue } from "./business-money-value";
import { SetupValue } from "./owner-setup-fields";

export const canvasStep = {
  group: { label: "Choice group", icon: "list" },
  condition: { label: "Condition", icon: "link" },
  action: { label: "Action", icon: "tune" },
} as const;

export type CanvasStep = keyof typeof canvasStep;
type CanvasLine = {
  id: string;
  text: string;
  detail?: string;
  price?: number;
  extra?: boolean;
};

export type MenuCanvasNode = Node<
  {
    kind: CanvasStep;
    title: string;
    subtitle?: string;
    lines?: CanvasLine[];
    order?: number;
    issue?: string;
    active?: boolean;
    currency: string;
    onEdit: (id: string) => void;
    onRemove: (id: string) => void;
  },
  "menuStep"
>;

function StepPort({
  side,
  answer,
  connectable,
}: {
  side: "in" | "out";
  answer?: string;
  connectable: boolean;
}) {
  const input = side === "in";

  return (
    <Handle
      type={input ? "target" : "source"}
      id={answer === undefined ? side : canvasAnswerHandle(answer)}
      position={input ? Position.Left : Position.Right}
      className={styles.port}
      isConnectable={connectable}
      isConnectableStart={!input}
      isConnectableEnd={input}
      aria-hidden="true"
    />
  );
}

export function BusinessMenuCanvasNode({
  id,
  data,
  selected,
  isConnectable,
}: NodeProps<MenuCanvasNode>) {
  const { kind, title, subtitle, order, issue, active, lines = [], currency } = data;
  const { label, icon } = canvasStep[kind];
  const isGroup = kind === "group";
  const lineIds = lines.map((line) => line.id).join("\n");
  const updateNode = useUpdateNodeInternals();

  useEffect(() => {
    updateNode(id);
  }, [id, lineIds, updateNode]);

  return (
    <article
      className={styles.node}
      data-kind={kind}
      data-active={active || undefined}
      data-selected={selected || undefined}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest(`.${styles.nodeLines}, .${styles.nodeSubtitle}`) &&
          !event.target.closest(`.${styles.port}`)
        )
          data.onEdit(id);
      }}
    >
      {!isGroup && <StepPort side="in" connectable={isConnectable} />}
      {kind === "condition" && <StepPort side="out" connectable={isConnectable} />}
      <header className={styles.nodeHeader}>
        <span className={styles.stepIcon}>
          <Icon name={icon} aria-hidden="true" />
        </span>
        <div className={styles.nodeHeadings}>
          <span className={styles.stepType}>
            {label}
            {order && (
              <>
                {" "}
                <span aria-hidden="true">·</span> <SetupValue value={order} />
              </>
            )}
          </span>
          <strong className={styles.stepTitle}>{title}</strong>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className={styles.nodeEdit}
          aria-label={`Delete ${label.toLowerCase()} ${title}`}
          title={`Delete ${label.toLowerCase()}`}
          disabled={!isConnectable}
          onClick={(event) => {
            event.stopPropagation();
            data.onRemove(id);
          }}
        >
          <Icon name="delete" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className={styles.nodeEdit}
          aria-label={`Edit ${label.toLowerCase()} ${title}`}
          onClick={(event) => {
            event.stopPropagation();
            data.onEdit(id);
          }}
        >
          <Icon name="edit" aria-hidden="true" />
        </Button>
      </header>
      {subtitle && <p className={styles.nodeSubtitle}>{subtitle}</p>}
      {lines.length > 0 && (
        <ul className={styles.nodeLines}>
          {(isGroup ? lines : lines.slice(0, 3)).map((line) => (
            <li key={line.id} className={styles.nodeLine}>
              <span className={styles.lineLabel}>{line.text}</span>
              {line.detail && <span className={styles.lineDetail}>{line.detail}</span>}
              {line.price !== undefined && (
                <span className={styles.linePrice}>
                  {line.extra && "+"}
                  <BusinessMoneyValue amount={line.price} currency={currency} />
                </span>
              )}
              {isGroup && <StepPort side="out" answer={line.id} connectable={isConnectable} />}
            </li>
          ))}
          {!isGroup && lines.length > 3 && (
            <li className={styles.nodeSubtitle}>
              <SetupValue value={lines.length - 3} /> more in settings
            </li>
          )}
        </ul>
      )}
      {issue && (
        <p className={styles.nodeIssue}>
          <Icon name="error" aria-hidden="true" /> {issue}
        </p>
      )}
      {active && (
        <p className={styles.nodeActive}>
          <Icon name="check" aria-hidden="true" /> Matches guest preview
        </p>
      )}
    </article>
  );
}
