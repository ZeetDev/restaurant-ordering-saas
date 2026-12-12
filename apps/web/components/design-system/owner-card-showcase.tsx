"use client";

import { type MouseEvent, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardFooter, CardHeader } from "@workspace/ui/components/m3e/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Progress } from "@workspace/ui/components/m3e/progress";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/m3e/toggle-group";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { formatMoney } from "@workspace/ui/lib/currency";

import {
  ownerCardPaymentPeriods,
  ownerCardQueue,
  ownerCardSetup,
  ownerCardStory,
} from "@/data/static/owner-card-showcase";

import { OwnerManagementCards } from "./owner-card-management";

function OwnerSetupCards() {
  const { tasks } = ownerCardSetup;
  const [completed, setCompleted] = useState<number>(ownerCardSetup.completedCount);
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const setupTrigger = useRef<HTMLButtonElement>(null);
  const nextTask = tasks[completed];
  const currentTask = nextTask ?? tasks[tasks.length - 1]!;
  const reviewedTask = reviewIndex === null ? null : tasks[reviewIndex];

  function openReview(event: MouseEvent<HTMLButtonElement>) {
    hapticFeedback("selection");
    setupTrigger.current = event.currentTarget;
    setReviewIndex(Math.min(completed, tasks.length - 1));
  }

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <Card size="lg" variant="filled">
        <CardHeader>
          <Typography as="h4" variant="S1">
            Setup progress
          </Typography>
          <Typography variant="B2" tone="muted">
            {ownerCardSetup.restaurant}
          </Typography>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Typography as="p" variant="S2" role="status">
              <span aria-hidden="true">
                <SlidingNumber value={completed} /> of {tasks.length} steps complete
              </span>
              <span className="sr-only">
                {completed} of {tasks.length} steps complete
              </span>
            </Typography>
            <Progress
              animateOnMount
              value={completed}
              max={tasks.length}
              aria-label="Restaurant setup progress"
              aria-valuetext={`${completed} of ${tasks.length} steps complete`}
            />
          </div>
          <ol className="grid gap-2">
            {tasks.map((task, index) => {
              const done = index < completed;
              const active = index === completed;
              return (
                <li
                  key={task.name}
                  aria-current={active ? "step" : undefined}
                  className="flex flex-wrap items-center gap-2"
                >
                  <Icon
                    name={done ? "check_circle" : active ? "arrow_forward" : "circle"}
                    className={done || active ? "text-primary" : "text-on-surface-variant"}
                    size={20}
                  />
                  <Typography
                    as="span"
                    variant={active ? "S2" : "B2"}
                    tone={done || active ? "default" : "muted"}
                  >
                    {task.name}
                    {done && <span className="sr-only">, complete</span>}
                  </Typography>
                  {active && <Badge variant="secondary">Next</Badge>}
                </li>
              );
            })}
          </ol>
        </CardContent>
        <CardFooter className="mt-auto">
          <Button onClick={openReview}>
            {nextTask ? "Continue setup" : "Review setup"}
            <Icon name="arrow_forward" />
          </Button>
        </CardFooter>
      </Card>

      <Card size="lg" variant="outlined">
        <CardHeader>
          <Typography as="h4" variant="S1">
            Setup task
          </Typography>
        </CardHeader>
        <CardContent className="grid content-start gap-3">
          <div className="grid size-12 place-items-center rounded-full bg-tertiary-container text-on-tertiary-container">
            <Icon name={completed === 2 ? "qr_code_2" : "notifications"} />
          </div>
          <Badge variant={nextTask ? "tertiary" : "secondary"}>
            <Icon
              name={nextTask ? "schedule" : "check_circle"}
              fill={false}
              data-icon="inline-start"
            />
            {nextTask ? "Needs review" : "Reviewed"}
          </Badge>
          <Typography as="h5" variant="H2">
            {currentTask.name}
          </Typography>
          <Typography variant="B2" tone="muted">
            {currentTask.description}
          </Typography>
        </CardContent>
        <CardFooter className="mt-auto">
          <Button variant="tonal" onClick={openReview}>
            {nextTask ? "Review task" : "View review"}
          </Button>
        </CardFooter>
      </Card>

      <Dialog
        open={reviewIndex !== null}
        onOpenChange={(open) => {
          if (!open) setReviewIndex(null);
        }}
      >
        <DialogContent finalFocus={setupTrigger} showCloseButton={false}>
          {reviewedTask && (
            <>
              <DialogHeader>
                <DialogTitle>{reviewedTask.name}</DialogTitle>
                <DialogDescription>{reviewedTask.description}</DialogDescription>
              </DialogHeader>
              <ul className="grid gap-3">
                {reviewedTask.checks.map((check) => (
                  <li key={check} className="flex items-start gap-2">
                    <Icon name="check" className="text-primary" size={20} />
                    <Typography as="span" variant="B2">
                      {check}
                    </Typography>
                  </li>
                ))}
              </ul>
              <DialogFooter>
                <DialogClose render={<Button variant="text" />}>Close</DialogClose>
                {reviewIndex === completed && (
                  <Button
                    onClick={() => {
                      hapticFeedback("selection");
                      setCompleted((count) => Math.min(count + 1, tasks.length));
                      setReviewIndex(null);
                    }}
                  >
                    Mark reviewed
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QueueMetricCard() {
  const oldest = Math.max(...ownerCardQueue.map(({ minutes }) => minutes));

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) hapticFeedback("selection");
      }}
    >
      <Card size="lg" variant="filled" className="h-full">
        <CardHeader>
          <Typography as="h4" variant="S1">
            Orders waiting
          </Typography>
        </CardHeader>
        <CardContent className="grid gap-3">
          <Typography variant="Display">{ownerCardQueue.length}</Typography>
          <Typography variant="B2">Awaiting kitchen acceptance</Typography>
          <Typography variant="B2" tone="muted" className="flex items-center gap-2">
            <Icon name="schedule" size={18} />
            Oldest waiting {oldest} min
          </Typography>
        </CardContent>
        <CardFooter className="mt-auto">
          <DialogTrigger render={<Button variant="tonal" />}>Review queue</DialogTrigger>
        </CardFooter>
      </Card>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Orders awaiting acceptance</DialogTitle>
          <DialogDescription>Sample queue, oldest first.</DialogDescription>
        </DialogHeader>
        <ul className="divide-y divide-outline-variant">
          {ownerCardQueue.map(({ id, table, minutes }) => (
            <li key={id} className="flex flex-wrap justify-between gap-2 py-2">
              <Typography as="span" variant="S2">
                {id} · Table {table}
              </Typography>
              <Typography as="span" variant="B2" tone="muted">
                {minutes} min
              </Typography>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose render={<Button variant="text" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PaymentAmount({ value }: { value: number }) {
  return (
    <>
      <span aria-hidden="true">
        ₹<SlidingNumber value={value} useGrouping locale="en-IN" decimalPlaces={2} />
      </span>
      <span className="sr-only">{formatMoney(value)}</span>
    </>
  );
}

function PaymentBreakdownCard() {
  const [period, setPeriod] = useState<(typeof ownerCardPaymentPeriods)[number]["id"]>("today");
  const selected = ownerCardPaymentPeriods.find(({ id }) => id === period)!;
  const total = selected.amounts.reduce((sum, { value }) => sum + value, 0);

  return (
    <Card size="lg" variant="outlined" className="h-full">
      <CardHeader>
        <Typography as="h4" variant="S1">
          Payments collected
        </Typography>
      </CardHeader>
      <CardContent className="grid gap-4">
        <ToggleGroup
          aria-label="Payment period"
          variant="tonal"
          size="sm"
          spacing={0}
          value={[period]}
          onValueChange={([next]) => {
            if ((next !== "today" && next !== "yesterday") || next === period) return;
            hapticFeedback("selection");
            setPeriod(next);
          }}
        >
          {ownerCardPaymentPeriods.map(({ id, label }) => (
            <ToggleGroupItem key={id} value={id}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Typography variant="Total" role="status">
          <span className="sr-only">{selected.label} total </span>
          <PaymentAmount value={total} />
        </Typography>
        <ul className="grid gap-3">
          {selected.amounts.map(({ label, value, icon }) => (
            <li key={label} className="grid gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Typography as="span" variant="B2" className="inline-flex items-center gap-2">
                  <Icon name={icon} size={18} />
                  {label}
                </Typography>
                <Typography as="span" variant="S2">
                  <PaymentAmount value={value} />
                </Typography>
              </div>
              <div aria-hidden="true">
                <Progress animateOnMount value={value} max={total} />
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ProductStoryCard() {
  return (
    <Card size="lg" variant="filled">
      <CardContent className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:gap-8">
        <div className="grid min-w-0 justify-items-start gap-3">
          <Typography as="h4" variant="Display" className="max-w-[16ch] text-balance">
            {ownerCardStory.title}
          </Typography>
          <Typography className="max-w-[40ch] text-pretty" tone="muted">
            {ownerCardStory.description}
          </Typography>
          <Button
            nativeButton={false}
            role="link"
            render={<Link href="/design-system/card?view=guest" />}
            onClick={() => hapticFeedback("selection")}
          >
            Preview guest ordering
            <Icon name="arrow_forward" />
          </Button>
        </div>
        <div className="relative isolate grid aspect-square w-full max-w-64 place-items-center justify-self-center">
          <Shape
            name="6-sided-cookie"
            aria-hidden="true"
            className="absolute inset-0 size-full bg-tertiary-container"
          />
          <Image
            src={ownerCardStory.image}
            alt={ownerCardStory.alt}
            width={256}
            height={256}
            sizes="(max-width: 360px) 70vw, 256px"
            className="relative size-full object-contain"
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function OwnerCardShowcase() {
  return (
    <section
      aria-labelledby="owner-card-heading"
      className="grid min-w-0 gap-8 pt-6 sm:gap-10 sm:pt-8"
    >
      <header className="grid gap-1">
        <Typography as="h2" id="owner-card-heading" variant="H1">
          Owner &amp; admin
        </Typography>
        <Typography variant="B2" tone="muted">
          Sample setup and service records for {ownerCardSetup.restaurant}.
        </Typography>
      </header>
      <section aria-labelledby="owner-card-setup" className="grid gap-3">
        <Typography as="h3" id="owner-card-setup" variant="H2">
          Restaurant setup
        </Typography>
        <OwnerSetupCards />
      </section>
      <section aria-labelledby="owner-card-management" className="grid gap-3">
        <Typography as="h3" id="owner-card-management" variant="H2">
          Restaurant management
        </Typography>
        <OwnerManagementCards />
      </section>
      <section aria-labelledby="owner-card-service" className="grid gap-3">
        <Typography as="h3" id="owner-card-service" variant="H2">
          Service at a glance
        </Typography>
        <div className="grid gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <QueueMetricCard />
          <PaymentBreakdownCard />
        </div>
      </section>
      <section aria-labelledby="owner-card-story" className="grid gap-3">
        <Typography as="h3" id="owner-card-story" variant="H2">
          Product story
        </Typography>
        <ProductStoryCard />
      </section>
    </section>
  );
}
