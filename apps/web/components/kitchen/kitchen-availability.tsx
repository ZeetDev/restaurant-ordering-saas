"use client";

import { useId, useRef, useState } from "react";

import {
  IconAlertCircle,
  IconCheck,
  IconHistory,
  IconInfoCircle,
  IconLayersIntersect,
  IconRefresh,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import {
  ActivityRecord,
  useActivity,
  useActivityAcknowledgement,
  useActivityOpened,
} from "@workspace/ui/components/activity";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Notice } from "@workspace/ui/components/notice";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";

import { filterKitchenMenu } from "@/lib/kitchen-menu";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import type { KitchenMenuItem } from "@/data/static/kitchen-menu";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";
import styles from "./kitchen-workspace.module.css";

const availabilityOptions = [
  { value: "sold-out", label: "Mark sold out" },
  { value: "available", label: "Make available" },
];
const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

function MenuSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label id={id} className="text-label">
        {label}
      </label>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger aria-labelledby={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function MenuRow({
  item,
  when,
  onToggle,
}: {
  item: KitchenMenuItem;
  when?: string;
  onToggle: (item: KitchenMenuItem) => void;
}) {
  const categoryName =
    useRestaurantPreview().adminSetupDrafts.categories.value.find((row) => row.id === item.category)
      ?.name ?? item.category;
  const ref = useRef<HTMLTableRowElement>(null);
  useActivityAcknowledgement(ref, [`menu:${item.id}`]);
  return (
    <tr ref={ref} role="row" data-sold-out={!item.available}>
      <td role="cell">
        <span className={styles.itemName}>{item.name}</span>
        <span
          className={`mt-1 block text-caption ${item.available ? "text-muted-foreground" : "text-restaurant-error-ink"}`}
        >
          {when ? `Changed ${when.toLowerCase()}` : "Sample menu item"}
        </span>
      </td>
      <td role="cell">
        <span className={styles.mobileLabel}>Category: </span>
        {categoryName}
      </td>
      <td role="cell" className="tabular-nums">
        <span className={styles.mobileLabel}>Price: </span>
        {money(item.price)}
      </td>
      <td role="cell">
        <div className={styles.statusGroup}>
          <KitchenActivityBadge id={item.id} resource="menu" interactive />
          <Badge variant={item.available ? "success" : "destructive"}>
            <span className="flex items-center gap-1">
              {item.available ? (
                <IconCheck aria-hidden="true" className="size-3.5" />
              ) : (
                <IconX aria-hidden="true" className="size-3.5" />
              )}
              {item.available ? "Available" : "Sold out"}
            </span>
          </Badge>
          <label
            htmlFor={`menu-switch-${item.id}`}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-1"
          >
            <span className="sr-only">Available to order: {item.name}</span>
            <Switch
              id={`menu-switch-${item.id}`}
              checked={item.available}
              onCheckedChange={() => onToggle(item)}
              className={styles.availabilitySwitch}
            />
          </label>
        </div>
      </td>
    </tr>
  );
}

export function KitchenAvailability() {
  const { menu, setAvailability, resetMenu, workspaceActive, viewRevision } = useKitchenPreview();
  const { acknowledge } = useActivity();
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [soldOutOnly, setSoldOutOnly] = useState(false);
  const [opening, setOpening] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState("all");
  const [bulkAction, setBulkAction] = useState("sold-out");
  const bulkSubmitted = useRef(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const searchId = useId();
  const shown = filterKitchenMenu(menu.items, category, query, soldOutOnly);
  const availableCount = menu.items.filter((item) => item.available).length;
  const sharedCategories = useRestaurantPreview().adminSetupDrafts.categories.value;
  const kitchenMenuCategories = [
    { value: "all", label: "All categories" },
    ...sharedCategories.map((row) => ({ value: row.id, label: row.name })),
  ];
  const categoriesCount = new Set(menu.items.map((item) => item.category)).size;
  const bulkTargets = menu.items.filter(
    (item) => bulkCategory === "all" || item.category === bulkCategory,
  );
  const bulkChanges = bulkTargets.filter((item) => item.available !== (bulkAction === "available"));
  useActivityOpened(
    workspaceActive ? shown.map((item) => `menu:${item.id}`) : [],
    `availability:${opening}:${viewRevision}`,
  );

  function changeView(nextCategory = category, nextQuery = query, nextSold = soldOutOnly) {
    setCategory(nextCategory);
    setQuery(nextQuery);
    setSoldOutOnly(nextSold);
    setOpening((value) => value + 1);
  }

  function toggleItem(item: KitchenMenuItem) {
    acknowledge([`menu:${item.id}`]);
    if (setAvailability([item.id], !item.available)) return;
    setFeedback(
      `Preview: ${item.name} is now ${item.available ? "sold out" : "available"}. Existing tickets are unchanged.`,
    );
    window.requestAnimationFrame(() =>
      (document.getElementById(`menu-switch-${item.id}`) ?? feedbackRef.current)?.focus(),
    );
  }

  function openBulk() {
    bulkSubmitted.current = false;
    setBulkCategory(category);
    setBulkAction("sold-out");
    setBulkOpen(true);
  }

  return (
    <div className={styles.workspace}>
      <section className={styles.metrics} aria-label="Menu availability summary">
        {[
          {
            label: "Available",
            value: availableCount,
            hint: "items available to order",
            group: "availability:available",
          },
          {
            label: "Sold out",
            value: menu.items.length - availableCount,
            hint: "excluded from new orders",
            group: "availability:sold-out",
          },
          {
            label: "Categories",
            value: categoriesCount,
            hint: "menu sections",
            group: "availability",
          },
        ].map((metric) => (
          <div className={styles.metric} key={metric.label}>
            <p className={styles.metricLabel}>{metric.label}</p>
            <p className={styles.metricValue}>
              <span aria-hidden="true">
                <SlidingNumber value={metric.value} />
              </span>
              <span className="sr-only">
                {metric.value} {metric.label.toLowerCase()}
              </span>
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-caption text-muted-foreground">{metric.hint}</p>
              <KitchenActivityBadge group={metric.group} resource="menu" />
            </div>
          </div>
        ))}
        <div className={styles.metric}>
          <p className={styles.metricLabel}>Last change</p>
          <p className="text-heading font-bold">{menu.changes[0]?.when ?? "No changes"}</p>
          <p className="text-caption text-muted-foreground">
            {menu.changes[0]?.name ?? "Sample menu"}
          </p>
        </div>
      </section>

      <Tabs value={category} onValueChange={(value) => changeView(String(value))}>
        <div className={styles.toolbar}>
          <div className={styles.searchRow}>
            <div className="grid min-w-0 flex-[1_1_18rem] gap-2">
              <label htmlFor={searchId} className="text-label">
                Search menu
              </label>
              <div className="relative">
                <IconSearch
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3.5 left-4 size-5 text-muted-foreground"
                />
                <Input
                  id={searchId}
                  type="search"
                  value={query}
                  placeholder="Search menu items…"
                  onChange={(event) => changeView(category, event.target.value)}
                  className="px-12"
                />
                {query && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-0.5 right-1"
                    aria-label="Clear menu search"
                    onClick={() => {
                      changeView(category, "");
                      document.getElementById(searchId)?.focus();
                    }}
                  >
                    <IconX aria-hidden="true" className="size-4" />
                  </Button>
                )}
              </div>
            </div>
            <Button
              variant={soldOutOnly ? "secondary" : "outline"}
              aria-pressed={soldOutOnly}
              onClick={() => changeView(category, query, !soldOutOnly)}
            >
              <IconAlertCircle aria-hidden="true" className="size-4" />
              Sold out only
            </Button>
            <Button variant="outline" onClick={openBulk}>
              <IconLayersIntersect aria-hidden="true" className="size-4" />
              Bulk actions
            </Button>
          </div>
          <TabsList variant="tonal" aria-label="Menu categories">
            <TabsTrigger
              value="all"
              onClick={() => {
                if (category === "all") changeView();
              }}
            >
              All items
              <KitchenActivityBadge group="availability" resource="menu" />
            </TabsTrigger>
            {kitchenMenuCategories.slice(1).map((entry) => (
              <TabsTrigger
                value={entry.value}
                key={entry.value}
                onClick={() => {
                  if (category === entry.value) changeView();
                }}
              >
                {entry.label}
                <KitchenActivityBadge group={`category:${entry.value}`} resource="menu" />
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value={category}>
          <div className={styles.menuGrid}>
            <section
              className={`${styles.panel} ${styles.menuPanel}`}
              aria-labelledby="kitchen-menu-heading"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div>
                  <h2 id="kitchen-menu-heading" className="text-heading font-bold">
                    Menu items
                  </h2>
                  <p className="mt-1 text-caption text-muted-foreground">
                    Read-only sample prices · Availability controls only
                  </p>
                </div>
                <Badge variant="neutral">
                  <span aria-hidden="true">
                    <SlidingNumber value={shown.length} />
                  </span>
                  <span className="sr-only">{shown.length}</span> of {menu.items.length} items
                </Badge>
              </div>
              {shown.length ? (
                <table
                  className={styles.menuTable}
                  role="table"
                  aria-label="Sample menu availability"
                >
                  <thead>
                    <tr role="row">
                      <th scope="col">Item</th>
                      <th scope="col">Category</th>
                      <th scope="col">Price</th>
                      <th scope="col" className="text-right">
                        Status & availability
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((item) => (
                      <MenuRow
                        key={item.id}
                        item={item}
                        when={
                          menu.changes.find((change) => change.itemId === item.id)?.when ??
                          (item.revision > 1 ? "Just now" : undefined)
                        }
                        onToggle={toggleItem}
                      />
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="grid justify-items-center gap-3 px-5 py-14 text-center">
                  <IconSearch aria-hidden="true" className="size-8 text-muted-foreground" />
                  <h3 className="text-heading font-semibold">No menu items match</h3>
                  <p className="text-body text-muted-foreground">
                    Try another search or clear the category and sold-out filters.
                  </p>
                  <Button variant="outline" onClick={() => changeView("all", "", false)}>
                    Clear filters
                  </Button>
                </div>
              )}
            </section>
            <aside
              className={`${styles.panel} grid gap-6`}
              aria-label="Availability guidance and recent changes"
            >
              <div>
                <h2 className="text-heading font-bold">Kitchen controls</h2>
                <p className="mt-2 text-body text-muted-foreground">
                  Keep availability up to date during service.
                </p>
              </div>
              <Notice
                tone="warning"
                title="A whole category sold out?"
                icon={<IconLayersIntersect className="size-4" />}
              >
                Use bulk actions to update a category together.
              </Notice>
              <section aria-labelledby="menu-recent-changes">
                <h3
                  id="menu-recent-changes"
                  className="mb-3 flex items-center gap-2 text-sm font-semibold"
                >
                  <IconHistory aria-hidden="true" className="size-4" />
                  Recent changes
                </h3>
                <ul className="divide-y divide-border">
                  {menu.changes
                    .filter(
                      (change, index, all) =>
                        all.findIndex((entry) => entry.itemId === change.itemId) === index,
                    )
                    .slice(0, 6)
                    .map((change) => (
                      <li key={change.id} className="py-3">
                        <ActivityRecord ids={[`menu:${change.itemId}`]}>
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-semibold wrap-anywhere">{change.name}</p>
                            <span className="shrink-0 text-caption text-muted-foreground">
                              {change.when}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={`text-caption ${change.available ? "text-restaurant-success-ink" : "text-restaurant-error-ink"}`}
                            >
                              {change.available ? "Available" : "Sold out"}
                            </p>
                            <KitchenActivityBadge id={change.itemId} resource="menu" interactive />
                          </div>
                        </ActivityRecord>
                      </li>
                    ))}
                </ul>
              </section>
              <Notice
                tone="neutral"
                title="Existing tickets stay unchanged"
                icon={<IconInfoCircle className="size-4" />}
              >
                This separate sample menu controls future ordering availability only. Accepted
                tickets retain their items.
              </Notice>
            </aside>
          </div>
        </TabsContent>
      </Tabs>

      <div
        ref={feedbackRef}
        role="status"
        tabIndex={-1}
        aria-atomic="true"
        className="outline-none"
      >
        {feedback && (
          <Notice tone="success" icon={<IconCheck className="size-4" />}>
            {feedback}
          </Notice>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-caption text-muted-foreground">
        <p>
          Design preview · Availability changes affect all restaurant role previews in this browser.
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (resetMenu()) return;
            changeView("all", "", false);
            setFeedback("Sample menu restored. Existing tickets are unchanged.");
          }}
        >
          <IconRefresh aria-hidden="true" className="size-4" />
          Reset sample menu
        </Button>
      </div>

      <Dialog open={bulkOpen && workspaceActive} onOpenChange={setBulkOpen}>
        <DialogContent
          finalFocus={() =>
            document.getElementById("kitchen-connection-title") ??
            document.getElementById("kitchen-session-title") ??
            (bulkSubmitted.current ? feedbackRef.current : true)
          }
        >
          <DialogHeader>
            <DialogTitle>Update menu availability</DialogTitle>
            <DialogDescription>
              Apply a confirmed change to a whole sample category. Existing kitchen tickets will
              stay unchanged.
            </DialogDescription>
          </DialogHeader>
          <MenuSelect
            label="Category to update"
            value={bulkCategory}
            options={kitchenMenuCategories}
            onChange={setBulkCategory}
          />
          <MenuSelect
            label="New availability"
            value={bulkAction}
            options={availabilityOptions}
            onChange={setBulkAction}
          />
          <Notice
            tone={bulkAction === "sold-out" ? "warning" : "neutral"}
            icon={<IconInfoCircle className="size-4" />}
          >
            <span aria-hidden="true">
              <SlidingNumber value={bulkChanges.length} />
            </span>
            <span className="sr-only">{bulkChanges.length}</span> of {bulkTargets.length} items will
            change. This includes items hidden by search and filters.
          </Notice>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button
              variant={bulkAction === "sold-out" ? "destructive" : "default"}
              disabled={!bulkChanges.length}
              onClick={() => {
                bulkSubmitted.current = true;
                acknowledge(bulkChanges.map((item) => `menu:${item.id}`));
                const error = setAvailability(
                  bulkChanges.map((item) => item.id),
                  bulkAction === "available",
                );
                if (error) return;
                setFeedback(
                  `Preview: ${bulkChanges.length} items ${bulkAction === "available" ? "made available" : "marked sold out"}. Existing tickets are unchanged.`,
                );
                setBulkOpen(false);
              }}
            >
              Confirm update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
