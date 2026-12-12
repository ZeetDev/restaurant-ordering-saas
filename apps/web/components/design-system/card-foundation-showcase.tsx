"use client";

import Image from "next/image";
import { useState } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
} from "@workspace/ui/components/m3e/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/m3e/collapsible";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { RecordActionsMenu } from "@workspace/ui/components/m3e/record-actions-menu";
import { Separator } from "@workspace/ui/components/m3e/separator";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import {
  cardFoundationPanels,
  cardFoundationSurfaces,
  cardFoundationVisit,
} from "@/data/static/card-foundation-showcase";

const visit = cardFoundationVisit;

function VisitLinkCard() {
  return (
    <Card
      size="lg"
      interactive
      render={<a href="#card-visit-details" />}
      onClick={() => hapticFeedback("selection")}
      className="h-full justify-center"
    >
      <CardContent className="grid grid-cols-[minmax(0,1.25fr)_minmax(5rem,0.75fr)] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(5rem,0.85fr)] sm:gap-6">
        <div className="grid min-w-0 justify-items-start gap-3">
          <Badge variant="secondary">
            <Icon name="table_restaurant" data-icon="inline-start" />
            Dine-in
          </Badge>
          <Typography as="h3" variant="Display" className="text-balance">
            Table {visit.table}
          </Typography>
          <Typography variant="B2" tone="muted">
            {visit.seats} seats · {visit.location}
          </Typography>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-primary">
            <Typography as="span" variant="S3">
              View visit
            </Typography>
            <Icon name="arrow_forward" />
          </div>
        </div>
        <div
          aria-hidden="true"
          className="relative isolate grid aspect-square w-full max-w-60 place-items-center justify-self-center"
        >
          <Shape
            name="6-sided-cookie"
            className="absolute inset-0 size-full bg-tertiary-container"
          />
          <Image
            src={visit.image}
            alt=""
            width={256}
            height={256}
            sizes="(min-width: 1024px) 240px, (min-width: 640px) 200px, 128px"
            className="relative size-full object-contain"
          />
        </div>
      </CardContent>
    </Card>
  );
}

function TicketActionsCard() {
  const [ready, setReady] = useState(false);
  const [showNote, setShowNote] = useState(false);

  return (
    <Card size="lg" variant="outlined" className="h-full">
      <CardHeader>
        <CardAction>
          <RecordActionsMenu
            label="Kitchen ticket options"
            actions={[
              {
                label: showNote ? "Hide kitchen note" : "Show kitchen note",
                icon: "edit_note",
                onSelect: () => setShowNote(!showNote),
              },
              {
                label: "Reset ticket",
                icon: "refresh",
                disabled: !ready,
                onSelect: () => setReady(false),
              },
            ]}
          />
        </CardAction>
        <Typography as="h3" variant="S1">
          Ticket {visit.ticket}
        </Typography>
        <Typography variant="B2" tone="muted">
          Table {visit.table}
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div role="status">
          <Badge variant={ready ? "tertiary" : "secondary"}>
            <Icon name={ready ? "check_circle" : "skillet"} data-icon="inline-start" />
            {ready ? "Ready" : "Preparing"}
          </Badge>
        </div>
        <ul className="grid gap-1">
          {visit.items.map(({ name, quantity }) => (
            <Typography as="li" variant="B2" key={name}>
              {quantity} × {name}
            </Typography>
          ))}
        </ul>
        {showNote && (
          <Typography variant="B2" tone="muted">
            {visit.note}
          </Typography>
        )}
      </CardContent>
      <CardFooter className="mt-auto">
        <Button
          disabled={ready}
          onClick={() => {
            hapticFeedback("selection");
            setReady(true);
          }}
        >
          <Icon name="check" />
          Mark ready
        </Button>
      </CardFooter>
    </Card>
  );
}

function SurfaceComparison() {
  return (
    <section aria-labelledby="card-surfaces" className="grid gap-4">
      <div className="grid gap-1">
        <Typography as="h2" id="card-surfaces" variant="H2">
          Card surfaces
        </Typography>
        <Typography variant="B2" tone="muted">
          Compare the tonal fill, elevation, and outline on the same table record.
        </Typography>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {cardFoundationSurfaces.map(({ variant, label }) => (
          <figure key={variant} className="grid min-w-0 grid-rows-[1fr_auto] gap-2">
            <Card variant={variant} className="justify-center">
              <CardContent className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <div className="grid size-12 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
                  <Icon name="table_restaurant" />
                </div>
                <div className="grid gap-1">
                  <Typography as="span" variant="S2">
                    Table {visit.table}
                  </Typography>
                  <Typography variant="B2" tone="muted">
                    {visit.seats} seats · {visit.location}
                  </Typography>
                </div>
              </CardContent>
            </Card>
            <Typography as="figcaption" variant="S3">
              {label}
            </Typography>
          </figure>
        ))}
      </div>
    </section>
  );
}

type Panel = (typeof cardFoundationPanels)[number]["id"];

function PanelSelection() {
  const [selected, setSelected] = useState<Panel[]>(["kitchen"]);

  return (
    <section aria-labelledby="card-selection" className="grid content-start gap-3">
      <Typography as="h2" id="card-selection" variant="H2">
        Selectable cards
      </Typography>
      <Typography variant="B2" tone="muted">
        Choose which panels a team member can open.
      </Typography>
      <div role="group" aria-label="Staff panel access" className="grid gap-2">
        {cardFoundationPanels.map(({ id, name, description, icon }) => {
          const pressed = selected.includes(id);
          return (
            <Card
              key={id}
              interactive
              variant="outlined"
              render={<button type="button" />}
              aria-pressed={pressed}
              aria-labelledby={`card-panel-${id}`}
              aria-describedby={`card-panel-${id}-description`}
              className="text-left aria-pressed:border-transparent aria-pressed:bg-secondary-container aria-pressed:text-on-secondary-container"
              onClick={() => {
                hapticFeedback("selection");
                setSelected((panels) =>
                  panels.includes(id) ? panels.filter((panel) => panel !== id) : [...panels, id],
                );
              }}
            >
              <CardContent
                render={<span />}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"
              >
                <Icon name={icon} fill="auto" />
                <span className="grid gap-1">
                  <Typography as="span" id={`card-panel-${id}`} variant="S2">
                    {name}
                  </Typography>
                  <Typography as="span" id={`card-panel-${id}-description`} variant="B2">
                    {description}
                  </Typography>
                </span>
                <span className="grid size-6 place-items-center">
                  {pressed && <Icon name="check_circle" fill />}
                </span>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

const subtotal = visit.items.reduce((total, item) => total + item.quantity * item.unitPrice, 0);

function BillDisclosure() {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="card-disclosure" className="grid content-start gap-3">
      <Typography as="h2" id="card-disclosure" variant="H2">
        Expandable card
      </Typography>
      <Typography variant="B2" tone="muted">
        Reveal the itemized bill while keeping the total in view.
      </Typography>
      <Collapsible
        open={open}
        onOpenChange={(next) => {
          hapticFeedback("selection");
          setOpen(next);
        }}
      >
        <Card size="lg" variant="outlined">
          <CardHeader>
            <CardAction>
              <Typography as="span" variant="Total">
                {formatMoney(subtotal + visit.tax)}
              </Typography>
            </CardAction>
            <Typography
              as="h3"
              id="card-visit-details"
              variant="S1"
              tabIndex={-1}
              className="scroll-mt-6"
            >
              Table {visit.table} bill
            </Typography>
            <Typography variant="B2" tone="muted">
              Total due
            </Typography>
          </CardHeader>
          <CollapsibleContent className="h-(--collapsible-panel-height) overflow-clip transition-[height] motion-spatial-fast data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
            <CardContent className="grid gap-3">
              <Separator />
              <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2">
                {visit.items.map(({ name, quantity, unitPrice }) => (
                  <div key={name} className="contents">
                    <Typography as="dt" variant="B2">
                      {quantity} × {name}
                    </Typography>
                    <Typography as="dd" variant="B2" className="text-right">
                      {formatMoney(quantity * unitPrice)}
                    </Typography>
                  </div>
                ))}
                <Typography as="dt" variant="B2" tone="muted">
                  Tax
                </Typography>
                <Typography as="dd" variant="B2" tone="muted" className="text-right">
                  {formatMoney(visit.tax)}
                </Typography>
              </dl>
            </CardContent>
          </CollapsibleContent>
          <CardFooter>
            <CollapsibleTrigger render={<Button variant="text" />}>
              {open ? "Hide breakdown" : "Show breakdown"}
              <Icon name={open ? "expand_less" : "expand_more"} />
            </CollapsibleTrigger>
          </CardFooter>
        </Card>
      </Collapsible>
    </section>
  );
}

export function CardFoundationShowcase() {
  return (
    <div className="grid gap-10 pt-5 sm:gap-12 sm:pt-7">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="card-link" className="grid grid-rows-[auto_1fr] gap-3">
          <Typography as="h2" id="card-link" variant="H2">
            Whole-card navigation
          </Typography>
          <VisitLinkCard />
        </section>
        <section aria-labelledby="card-actions" className="grid grid-rows-[auto_1fr] gap-3">
          <Typography as="h2" id="card-actions" variant="H2">
            Card with actions
          </Typography>
          <TicketActionsCard />
        </section>
      </div>
      <SurfaceComparison />
      <div className="grid items-start gap-8 md:grid-cols-2">
        <PanelSelection />
        <BillDisclosure />
      </div>
    </div>
  );
}
