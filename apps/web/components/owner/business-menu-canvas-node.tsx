"use client";

import { useEffect } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { IconTooltip } from "@workspace/ui/components/m3e/tooltip";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { Handle, type Node, type NodeProps, Position, useUpdateNodeInternals } from "@xyflow/react";

import { canvasAnswerHandle } from "@/lib/business-choice-canvas";
import { formatBusinessMoney } from "@/lib/business-money";

import styles from "./business-menu-choice-canvas.module.css";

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
    picking?: boolean;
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
          !data.picking &&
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
          <Typography as="span" variant="Caption">
            {label}
            {order && (
              <>
                {" "}
                <span aria-hidden="true">·</span> {order}
              </>
            )}
          </Typography>
          <Typography as="strong" variant="S2" className={styles.stepTitle}>
            {title}
          </Typography>
        </div>
        <IconTooltip
          icon="delete"
          label={`Delete ${label.toLowerCase()}`}
          render={
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className={styles.nodeEdit}
              aria-label={`Delete ${label.toLowerCase()} ${title}`}
              disabled={!isConnectable}
              onClick={(event) => {
                event.stopPropagation();
                data.onRemove(id);
              }}
            >
              <Icon name="delete" aria-hidden="true" />
            </Button>
          }
        />
        <IconTooltip
          icon="edit"
          label={`Edit ${label.toLowerCase()}`}
          render={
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
          }
        />
      </header>
      {subtitle && (
        <Typography variant="B2" className={styles.nodeSubtitle}>
          {subtitle}
        </Typography>
      )}
      {lines.length > 0 && (
        <ul className={styles.nodeLines}>
          {(isGroup ? lines : lines.slice(0, 3)).map((line) => (
            <li key={line.id} className={styles.nodeLine}>
              <Typography as="span" variant="B2" className={styles.lineLabel}>
                {line.text}
              </Typography>
              {line.detail && (
                <Typography as="span" variant="Caption">
                  {line.detail}
                </Typography>
              )}
              {line.price !== undefined && (
                <Typography as="span" variant="B2" className={`${styles.linePrice} tabular-nums`}>
                  {`${line.extra ? "+" : ""}${formatBusinessMoney(line.price, currency)}`}
                </Typography>
              )}
              {isGroup && <StepPort side="out" answer={line.id} connectable={isConnectable} />}
            </li>
          ))}
          {!isGroup && lines.length > 3 && (
            <Typography as="li" variant="B2" className={styles.nodeSubtitle}>
              {lines.length - 3} more in settings
            </Typography>
          )}
        </ul>
      )}
      {issue && (
        <Typography variant="B2" className={styles.nodeIssue}>
          <Icon name="error" aria-hidden="true" /> {issue}
        </Typography>
      )}
      {active && (
        <Typography variant="B2" className={styles.nodeActive}>
          <Icon name="check" aria-hidden="true" /> Applies in this preview
        </Typography>
      )}
    </article>
  );
}
