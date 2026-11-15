"use client";

import { useState } from "react";

import { ActivityRecord, useActivity, useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Item as NativeM3Item } from "@workspace/ui/components/m3e/item";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { adminDraftForItem, filterAdminMenu, isAdminMenuItemVisible } from "@/lib/admin-menu";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { type KitchenMenuItem } from "@/data/static/kitchen-menu";

import { AdminActivityBadge } from "./admin-activity";
import { AdminMenuNav } from "./admin-menu-nav";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminPanelHeading, AdminValue } from "./admin-ui";
import styles from "./admin-workspace.module.css";

export function AdminMenuManagement() {
  const state = useRestaurantPreview();
  const adminMenuCategories = state.adminSetupDrafts.categories.value.map((row) => ({
    id: row.id,
    label: row.name,
  }));
  const ready = useRestaurantPreviewReady();
  const { menuFilters: filters, setMenuFilters } = useAdminEdits();
  const { acknowledge } = useActivity();
  const { category, search, status } = filters;
  const [reordering, setReordering] = useState(false);
  const [confirmation, setConfirmation] = useState<KitchenMenuItem | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);
  const changeFilter = (patch: Partial<typeof filters>) => {
    setMenuFilters({ ...filters, ...patch });
    setReordering(false);
  };
  const items = state.menu.items;
  const drafts = Object.values(state.menuDrafts);
  const categoryName =
    adminMenuCategories.find((entry) => entry.id === category)?.label ?? "All menu items";
  const categories = state.adminSetupDrafts.categories.value;
  const visible =
    status === "drafts" ? [] : filterAdminMenu(items, category, search, status, categories);
  const draftOnly = drafts.filter(
    ({ draft }) =>
      !items.some((item) => item.id === draft.id) &&
      (status === "all" || status === "drafts") &&
      (category === "all" || draft.category === category) &&
      draft.name.toLocaleLowerCase("en-IN").includes(search.trim().toLocaleLowerCase("en-IN")),
  );
  const savedUpdates =
    status === "drafts"
      ? drafts.filter(
          ({ draft }) =>
            items.some((item) => item.id === draft.id) &&
            (category === "all" || draft.category === category) &&
            draft.name
              .toLocaleLowerCase("en-IN")
              .includes(search.trim().toLocaleLowerCase("en-IN")),
        )
      : [];
  const rowDrafts = [...draftOnly, ...savedUpdates];
  const newHref = `/admin/menu/new${category === "all" ? "" : `?category=${encodeURIComponent(category)}`}`;
  useActivityOpened(
    ready ? visible.map((item) => `menu:${item.id}`) : [],
    `admin-menu:${ready}:${category}:${status}:${search}`,
  );
  const canReorder = category !== "all" && status === "all" && !search.trim();

  function toggleAvailability() {
    if (!confirmation) return;
    try {
      restaurantPreview.dispatch({
        type: "adminAvailability",
        id: confirmation.id,
        available: !confirmation.available,
        expectedRevision: confirmation.revision,
      });
      acknowledge([`menu:${confirmation.id}`]);
      setFeedback({
        message: `${confirmation.name} is now ${confirmation.available ? "sold out" : isAdminMenuItemVisible(confirmation, categories) ? "available" : "in stock, but remains hidden from guests"} in the shared preview. Existing orders are unchanged.`,
        error: false,
      });
      setConfirmation(null);
    } catch (cause) {
      setFeedback({
        message: cause instanceof Error ? cause.message : "Unable to update this item. Try again.",
        error: true,
      });
      setConfirmation(null);
    }
  }
  function move(item: KitchenMenuItem, offset: number) {
    const ids = items.filter((entry) => entry.category === category).map((entry) => entry.id);
    const index = ids.indexOf(item.id);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    try {
      restaurantPreview.dispatch({ type: "reorderMenu", ids, category });
      setFeedback({
        message: `${item.name} moved ${offset < 0 ? "up" : "down"} in ${categoryName}.`,
        error: false,
      });
    } catch (cause) {
      setFeedback({
        message: cause instanceof Error ? cause.message : "Unable to reorder this category.",
        error: true,
      });
    }
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <AdminMenuNav active="items" />
      <dl className="grid grid-cols-2 gap-4 2xl:grid-cols-4">
        {[
          ["Menu items", items.length, "Published preview catalog"],
          [
            "Available",
            items.filter((item) => item.available && isAdminMenuItemVisible(item, categories))
              .length,
            "Visible and available to order",
          ],
          [
            "Sold out",
            items.filter((item) => !item.available).length,
            "Unavailable for new orders",
          ],
          ["Saved drafts", drafts.length, "New items and unpublished updates"],
        ].map(([label, value, note]) => (
          <NativeM3Card key={String(label)} variant={"outlined"}>
            <NativeM3CardContent>
              <dt className="text-body-medium text-muted-foreground">{label}</dt>
              <dd className="mt-2 text-headline-small font-bold">
                <AdminValue value={Number(value)} />
              </dd>
              <p className="mt-2 text-body-small text-muted-foreground">{note}</p>
            </NativeM3CardContent>
          </NativeM3Card>
        ))}
      </dl>
      <div className="flex flex-wrap items-end gap-4">
        <div className="grid min-w-0 flex-1 basis-72 gap-2">
          <label htmlFor="admin-menu-search" className="text-label-large font-semibold">
            Search menu items
          </label>
          <div className="relative">
            <Icon
              name="search"
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="admin-menu-search"
              type="search"
              value={search}
              onChange={(event) => changeFilter({ search: event.target.value })}
              placeholder="Search by name or description"
            ></Input>
          </div>
        </div>
        <div className="flex max-w-full min-w-0 flex-wrap gap-3">
          <Button
            nativeButton={false}
            render={<Link href="/admin/menu/import" />}
            variant={"outline"}
          >
            Import menu
          </Button>
          <Button
            nativeButton={false}
            render={<Link href="/admin/menu/categories" />}
            variant={"outline"}
          >
            Category setup
          </Button>
          <Button nativeButton={false} render={<Link href={newHref} />}>
            <Icon name="add" aria-hidden="true" />
            Add item
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={status} onValueChange={(value) => changeFilter({ status: value })}>
          <TabsList aria-label="Menu status">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="available">Available</TabsTrigger>
            <TabsTrigger value="sold-out">Sold out</TabsTrigger>
            <TabsTrigger value="hidden">Hidden</TabsTrigger>
            <TabsTrigger value="drafts">Drafts</TabsTrigger>
          </TabsList>
        </Tabs>
        <p className="text-body-small text-muted-foreground">
          Category layout drafts are available from Categories. Published item assignments stay
          unchanged.
        </p>
      </div>
      {feedback && (
        <NativeM3Alert variant={"default"} role={feedback.error ? "alert" : "status"}>
          {feedback.error ? (
            <Icon name="info" className="size-5" />
          ) : (
            <Icon name="check" className="size-5" />
          )}
          <NativeM3AlertDescription>{feedback.message}</NativeM3AlertDescription>
        </NativeM3Alert>
      )}
      <div className={styles.menuLayout}>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <h2 className="mb-4 text-title-large font-bold">Categories</h2>
            <div className={styles.categoryList} role="group" aria-label="Filter menu category">
              {[{ id: "all", label: "All items" }, ...adminMenuCategories].map((entry) => (
                <NativeM3Item
                  key={entry.id}
                  render={
                    <button
                      type="button"
                      aria-pressed={category === entry.id}
                      onClick={() => changeFilter({ category: entry.id })}
                    />
                  }
                >
                  <span>{entry.label}</span>
                  <span className="inline-flex min-w-6 justify-end">
                    <AdminValue
                      value={
                        items.filter((item) => entry.id === "all" || item.category === entry.id)
                          .length
                      }
                    />
                  </span>
                  <AdminActivityBadge
                    group={entry.id === "all" ? "menu" : `category:${entry.id}`}
                  />
                </NativeM3Item>
              ))}
            </div>
            <p className="mt-4 text-body-small text-muted-foreground">
              Choose a category to reorder its published items.
            </p>
          </NativeM3CardContent>
        </NativeM3Card>
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading title={categoryName}>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={!canReorder}
                  onClick={() => setReordering((value) => !value)}
                  variant={"outline"}
                >
                  {reordering ? "Done reordering" : "Reorder items"}
                </Button>
                <Button nativeButton={false} render={<Link href={newHref} />}>
                  <Icon name="add" aria-hidden="true" />
                  Add item
                </Button>
              </div>
            </AdminPanelHeading>
            <p className="mb-5 text-body-medium text-muted-foreground">
              <AdminValue value={visible.length + rowDrafts.length} />{" "}
              {status === "all" ? "items" : "matching items"} · Changes apply to future orders.
            </p>
            {!visible.length && !rowDrafts.length ? (
              <div className="grid justify-items-center gap-3 py-14 text-center">
                <Icon name="search" aria-hidden="true" className="size-7 text-muted-foreground" />
                <h3 className="text-title-large font-bold">No matching menu items</h3>
                <p className="max-w-prose text-body-medium text-muted-foreground">
                  Try another category or clear the filters. You can also add a new item.
                </p>
                <Button
                  onClick={() => changeFilter({ category: "all", search: "", status: "all" })}
                  variant={"outline"}
                >
                  Clear filters
                </Button>
              </div>
            ) : (
              <table className={styles.menuTable} role="table">
                <caption className="sr-only">Menu items in {categoryName}</caption>
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col">Item</th>
                    <th scope="col">Price</th>
                    <th scope="col">Availability</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {visible.map((item) => {
                    const detail = adminDraftForItem(item);
                    const siblings = items.filter((entry) => entry.category === category);
                    const position = siblings.findIndex((entry) => entry.id === item.id);
                    return (
                      <tr key={item.id} role="row">
                        <td role="cell">
                          <ActivityRecord ids={[`menu:${item.id}`]}>
                            <Link
                              href={`/admin/menu/${item.id}`}
                              className="block min-h-11 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span className="flex flex-wrap items-center gap-2 text-label-large font-semibold">
                                {item.name}
                                <AdminActivityBadge ids={[`menu:${item.id}`]} />
                                {state.menuDrafts[item.id] && (
                                  <Badge variant={"secondary"}>Draft saved</Badge>
                                )}
                              </span>
                              <span className="mt-1 block max-w-prose text-body-small text-muted-foreground">
                                {detail.dietaryLabel} · {detail.spiceLabel} spice
                                {detail.customerLabel && ` · ${detail.customerLabel}`}
                              </span>
                              {detail.shortDescription && (
                                <span className="mt-1 block max-w-prose text-body-small text-muted-foreground">
                                  {detail.shortDescription}
                                </span>
                              )}
                            </Link>
                          </ActivityRecord>
                        </td>
                        <td role="cell" className="whitespace-nowrap">
                          <span className={styles.mobileLabel}>Price: </span>
                          <AdminValue value={item.price} money />
                        </td>
                        <td role="cell">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant={((value: string) =>
                                value === "success" ||
                                value === "info" ||
                                value === "vegetarian" ||
                                value === "mild"
                                  ? "secondary"
                                  : value === "warning" || value === "medium"
                                    ? "tertiary"
                                    : value === "hot" || value === "nonVegetarian"
                                      ? "destructive"
                                      : value === "neutral"
                                        ? "outline"
                                        : "default")(
                                isAdminMenuItemVisible(item, categories)
                                  ? item.available
                                    ? "success"
                                    : "warning"
                                  : "neutral",
                              )}
                            >
                              {!isAdminMenuItemVisible(item, categories) ? (
                                <Icon
                                  name="visibility_off"
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              ) : item.available ? (
                                <Icon name="check" aria-hidden="true" className="size-3.5" />
                              ) : (
                                <Icon name="close" aria-hidden="true" className="size-3.5" />
                              )}
                              {!isAdminMenuItemVisible(item, categories)
                                ? detail.visible
                                  ? "Category hidden"
                                  : "Hidden"
                                : item.available
                                  ? "Available"
                                  : "Sold out"}
                            </Badge>
                            <label
                              htmlFor={`admin-available-${item.id}`}
                              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center"
                            >
                              <span className="sr-only">Item availability: {item.name}</span>
                              <Switch
                                id={`admin-available-${item.id}`}
                                checked={item.available}
                                onCheckedChange={() => {
                                  setFeedback(null);
                                  setConfirmation(item);
                                }}
                              ></Switch>
                            </label>
                            <AdminActivityBadge ids={[`menu:${item.id}`]} interactive />
                          </div>
                        </td>
                        <td role="cell">
                          <div className="flex gap-1">
                            {reordering ? (
                              <>
                                <Button
                                  aria-label={`Move ${item.name} up`}
                                  disabled={position === 0}
                                  onClick={() => move(item, -1)}
                                  variant={"outline"}
                                  size={"icon"}
                                >
                                  <Icon name="arrow_upward" aria-hidden="true" />
                                </Button>
                                <Button
                                  aria-label={`Move ${item.name} down`}
                                  disabled={position === siblings.length - 1}
                                  onClick={() => move(item, 1)}
                                  variant={"outline"}
                                  size={"icon"}
                                >
                                  <Icon name="arrow_downward" aria-hidden="true" />
                                </Button>
                              </>
                            ) : (
                              <Button
                                nativeButton={false}
                                aria-label={`Edit ${item.name}`}
                                render={<Link href={`/admin/menu/${item.id}`} />}
                                variant={"ghost"}
                              >
                                <Icon name="edit" aria-hidden="true" />
                                Edit
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {rowDrafts.map(({ draft }) => (
                    <tr key={`draft:${draft.id}`} role="row">
                      <td role="cell">
                        <p className="text-label-large font-semibold">
                          {draft.name || "Untitled item"}
                        </p>
                        <p className="mt-1 text-body-small text-muted-foreground">
                          Unpublished draft · Not changed for customers
                        </p>
                      </td>
                      <td role="cell">
                        {draft.price && Number.isFinite(Number(draft.price)) ? (
                          <AdminValue value={Number(draft.price)} money />
                        ) : (
                          "Price not set"
                        )}
                      </td>
                      <td role="cell">
                        <Badge variant={"secondary"}>Draft</Badge>
                      </td>
                      <td role="cell">
                        <Button
                          nativeButton={false}
                          render={<Link href={`/admin/menu/${draft.id}`} />}
                          variant={"ghost"}
                        >
                          Edit draft
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <NativeM3Alert variant={"info"} role={"status"}>
              {<Icon name="info" className="size-5" />}
              <NativeM3AlertDescription>
                Accepted kitchen tickets keep their original dishes, prices and notes. Configure
                options and add-ons from the menu navigation.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          </NativeM3CardContent>
        </NativeM3Card>
      </div>
      <Dialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmation?.available ? "Mark this item sold out?" : "Make this item available?"}
            </DialogTitle>
            <DialogDescription>
              {confirmation?.name} will{" "}
              {confirmation?.available
                ? "stop accepting new orders"
                : "be available for new orders"}{" "}
              in the shared preview. Existing orders stay unchanged. Hidden items stay hidden until
              published as visible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Cancel</DialogClose>
            <Button onClick={toggleAvailability}>
              {confirmation?.available ? "Mark sold out" : "Make available"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
