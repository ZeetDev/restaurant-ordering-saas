"use client";

import { type FormEvent, useState } from "react";

import {
  IconArrowDown,
  IconArrowUp,
  IconCheck,
  IconInfoCircle,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useActivityOpened } from "@workspace/ui/behavior/activity";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Checkbox as NativeM3Checkbox } from "@workspace/ui/components/m3e/checkbox";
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
import { Item as NativeM3Item } from "@workspace/ui/components/m3e/item";

import { optionSelection, requiredOptionsIssue, validateOptionGroups } from "@/lib/admin-setup";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { type AdminOptionGroup } from "@/data/static/admin-setup";

import { AdminActivityBadge } from "./admin-activity";
import { AdminMenuNav } from "./admin-menu-nav";
import { useAdminEdits } from "./admin-preview-provider";
import { AdminPanelHeading, AdminRule, AdminSelect, AdminValue } from "./admin-ui";

export function AdminOptions({ initialItem }: { initialItem?: string }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const [itemId, setItemId] = useState(initialItem ?? "paneer-tikka");
  const item = state.menu.items.find((entry) => entry.id === itemId);
  const record = state.optionGroups[itemId];
  const { optionEdits, setOptionEdit } = useAdminEdits();
  const session = optionEdits[itemId];
  const groups = session?.groups ?? record?.groups ?? [];
  const requiresSelection =
    groups.some((group) => group.min > 0) ||
    (session?.requiresSelection ?? record?.requiresSelection ?? false);
  const setupIssue = requiredOptionsIssue({
    revision: record?.revision ?? 0,
    groups,
    requiresSelection,
  });
  const [selectedGroup, setSelectedGroup] = useState("size");
  const group = groups.find((entry) => entry.id === selectedGroup) ?? groups[0];
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "reload" | null>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const conflict = !!session && session.revision !== (record?.revision ?? 0);
  useActivityOpened(ready ? [`options:${itemId}`] : [], `options:${ready}:${itemId}`);
  const tested = optionSelection(groups, selections);
  function change(next: AdminOptionGroup[]) {
    setOptionEdit(itemId, {
      groups: next,
      requiresSelection,
      revision: session?.revision ?? record?.revision ?? 0,
    });
    setFeedback(null);
    setSelections({});
  }
  function patch(patch: Partial<AdminOptionGroup>) {
    if (group)
      change(groups.map((entry) => (entry.id === group.id ? { ...group, ...patch } : entry)));
  }
  function addGroup() {
    const id = crypto.randomUUID();
    change([
      ...groups,
      {
        id,
        name: "",
        instruction: "",
        min: 0,
        max: 1,
        options: [{ id: crypto.randomUUID(), name: "", price: 0, default: false }],
      },
    ]);
    setSelectedGroup(id);
  }
  function save(event: FormEvent) {
    event.preventDefault();
    try {
      validateOptionGroups(groups);
      restaurantPreview.dispatch({
        type: "adminOptions",
        itemId,
        groups,
        requiresSelection,
        expectedRevision: session?.revision ?? record?.revision ?? 0,
      });
      setOptionEdit(itemId, null);
      setFeedback({
        text: setupIssue
          ? `Saved as incomplete setup. ${setupIssue} The item cannot receive new orders until fixed.`
          : "Option groups saved in the Admin preview.",
        error: !!setupIssue,
      });
    } catch (cause) {
      setFeedback({
        text:
          cause instanceof Error
            ? cause.message
            : "Unable to save these groups. Your changes are preserved.",
        error: true,
      });
    }
  }
  function confirmAction() {
    if (confirm === "delete" && group) {
      change(groups.filter((entry) => entry.id !== group.id));
      setSelectedGroup("");
    } else {
      setOptionEdit(itemId, null);
      setFeedback(null);
      setSelections({});
    }
    setConfirm(null);
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      <AdminMenuNav active="options" />
      <NativeM3Alert variant={"info"} role={"status"}>
        {<IconInfoCircle className="size-5" />}
        <NativeM3AlertTitle>{"Keep choices simple"}</NativeM3AlertTitle>
        <NativeM3AlertDescription>
          Configure required choices, optional extras and price differences. Test the selection
          below. Saved groups appear in guest and staff item selection. Each order keeps its
          selected choices and prices.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ["Option groups", groups.length],
          ["Required", groups.filter((entry) => entry.min > 0).length],
          ["Optional", groups.filter((entry) => !entry.min).length],
          [
            "Priced options",
            groups.flatMap((entry) => entry.options).filter((entry) => entry.price > 0).length,
          ],
        ].map(([label, count]) => (
          <NativeM3Card key={label} variant={"outlined"}>
            <NativeM3CardContent>
              <p className="text-body-medium text-muted-foreground">{label}</p>
              <p className="mt-2 text-headline-small font-bold">
                <AdminValue value={Number(count)} />
              </p>
            </NativeM3CardContent>
          </NativeM3Card>
        ))}
      </div>
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(15rem,1fr)_minmax(0,2fr)]">
        <NativeM3Card variant={"outlined"}>
          <NativeM3CardContent>
            <AdminPanelHeading
              title="Item & groups"
              description="Choose a published dish to configure its choices."
            />
            <AdminSelect
              label="Menu item"
              value={itemId}
              options={state.menu.items.map((entry) => ({ value: entry.id, label: entry.name }))}
              onChange={(id) => {
                setItemId(id);
                setSelectedGroup("");
                setSelections({});
                setFeedback(null);
              }}
            />
            <AdminRule
              label="This item needs a required choice"
              description={
                groups.some((entry) => entry.min > 0)
                  ? "Make every existing group optional (minimum 0) before turning off this item’s required-choice setting."
                  : "Keep this on for items that need a size or variant. Missing required groups block ordering and readiness. Turn off only if no required choice is intended."
              }
              checked={requiresSelection}
              disabled={groups.some((entry) => entry.min > 0)}
              onChange={(required) => {
                setOptionEdit(itemId, {
                  groups,
                  requiresSelection: required,
                  revision: session?.revision ?? record?.revision ?? 0,
                });
                setFeedback(null);
              }}
            />
            {setupIssue && (
              <NativeM3Alert variant={"tertiary"} role={"status"}>
                <NativeM3AlertDescription>{setupIssue}</NativeM3AlertDescription>
              </NativeM3Alert>
            )}
            <p className="mt-4 text-body-medium text-muted-foreground">
              {item ? (
                <>
                  <AdminValue value={item.price} money /> base price
                </>
              ) : (
                "Choose an item"
              )}
            </p>
            <div className="mt-5 grid gap-2">
              {groups.map((entry) => (
                <NativeM3Item
                  key={entry.id}
                  render={
                    <button
                      type="button"
                      aria-pressed={entry.id === group?.id}
                      onClick={() => setSelectedGroup(entry.id)}
                    />
                  }
                >
                  <span className="min-w-0 wrap-anywhere">
                    <span className="block text-label-large font-semibold">
                      {entry.name || "Untitled group"}
                    </span>
                    <span className="mt-1 block text-body-small text-muted-foreground">
                      {Number.isFinite(entry.min) && Number.isFinite(entry.max) ? (
                        <>
                          Choose <AdminValue value={entry.min} />–<AdminValue value={entry.max} />
                        </>
                      ) : (
                        "Review selection limits"
                      )}
                    </span>
                  </span>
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
                              : "default")(entry.min ? "warning" : "neutral")}
                  >
                    {entry.min ? "Required" : "Optional"}
                  </Badge>
                </NativeM3Item>
              ))}
            </div>
            <Button disabled={!item || groups.length >= 8} onClick={addGroup} variant={"outline"}>
              <IconPlus aria-hidden="true" />
              Add option group
            </Button>
            <div className="mt-4">
              <AdminActivityBadge ids={[`options:${itemId}`]} interactive />
            </div>
            {session && (
              <p className="mt-3 text-body-small text-muted-foreground">
                Unsaved groups stay here while you navigate Admin.
              </p>
            )}
          </NativeM3CardContent>
        </NativeM3Card>
        <form onSubmit={save} className="grid min-w-0 grid-cols-1 gap-6">
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title={group ? `Edit group · ${group.name || "New group"}` : "No option groups"}
                description="Save the item’s groups together after reviewing all changes."
              />
              {feedback && (
                <NativeM3Alert variant={"default"} role={feedback.error ? "alert" : "status"}>
                  {<IconInfoCircle className="size-5" />}
                  <NativeM3AlertDescription>{feedback.text}</NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              {conflict && (
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  <NativeM3AlertTitle>
                    {"These groups changed in another screen"}
                  </NativeM3AlertTitle>
                  <NativeM3AlertDescription>
                    <p>Your changes are preserved. Load the latest groups before saving.</p>
                    <Button type="button" onClick={() => setConfirm("reload")} variant={"outline"}>
                      Load latest groups
                    </Button>
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              {group ? (
                <div className="grid gap-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="grid gap-2 text-label-large font-semibold">
                      Group name *
                      <Input
                        value={group.name}
                        maxLength={60}
                        required
                        onChange={(event) => patch({ name: event.target.value })}
                      ></Input>
                    </label>
                    <label className="grid gap-2 text-label-large font-semibold">
                      Customer instruction
                      <Input
                        value={group.instruction}
                        maxLength={120}
                        onChange={(event) => patch({ instruction: event.target.value })}
                      ></Input>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="grid gap-2 text-label-large font-semibold">
                      Minimum choices
                      <Input
                        type="number"
                        min={0}
                        max={12}
                        required
                        value={Number.isFinite(group.min) ? group.min : ""}
                        onChange={(event) => patch({ min: event.target.valueAsNumber })}
                      ></Input>
                    </label>
                    <label className="grid gap-2 text-label-large font-semibold">
                      Maximum choices
                      <Input
                        type="number"
                        min={1}
                        max={12}
                        required
                        value={Number.isFinite(group.max) ? group.max : ""}
                        onChange={(event) => patch({ max: event.target.valueAsNumber })}
                      ></Input>
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-label-large font-semibold">Options</h3>
                    <Button
                      type="button"
                      disabled={group.options.length >= 12}
                      onClick={() =>
                        patch({
                          options: [
                            ...group.options,
                            { id: crypto.randomUUID(), name: "", price: 0, default: false },
                          ],
                        })
                      }
                      variant={"outline"}
                    >
                      <IconPlus aria-hidden="true" />
                      Add option
                    </Button>
                  </div>
                  <div className="divide-y divide-border">
                    {group.options.map((option, index) => (
                      <div
                        key={option.id}
                        className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_8rem]"
                      >
                        <label className="grid gap-2 text-label-large font-semibold">
                          Option name *
                          <Input
                            value={option.name}
                            required
                            maxLength={60}
                            onChange={(event) =>
                              patch({
                                options: group.options.map((entry) =>
                                  entry.id === option.id
                                    ? { ...option, name: event.target.value }
                                    : entry,
                                ),
                              })
                            }
                          ></Input>
                        </label>
                        <label className="grid gap-2 text-label-large font-semibold">
                          Extra price (₹)
                          <Input
                            type="number"
                            min={0}
                            max={100000}
                            step={1}
                            required
                            value={Number.isFinite(option.price) ? option.price : ""}
                            onChange={(event) =>
                              patch({
                                options: group.options.map((entry) =>
                                  entry.id === option.id
                                    ? { ...option, price: event.target.valueAsNumber }
                                    : entry,
                                ),
                              })
                            }
                          ></Input>
                        </label>
                        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-body-medium">
                            <NativeM3Checkbox
                              checked={option.default}
                              onCheckedChange={(checked) =>
                                patch({
                                  options: group.options.map((entry) =>
                                    entry.id === option.id
                                      ? { ...option, default: checked }
                                      : entry,
                                  ),
                                })
                              }
                            />
                            Default choice
                          </label>
                          <div className="flex gap-1">
                            <Button
                              type="button"
                              aria-label={`Move ${option.name || "option"} up`}
                              disabled={!index}
                              onClick={() => {
                                const next = [...group.options];
                                [next[index - 1], next[index]] = [next[index]!, next[index - 1]!];
                                patch({ options: next });
                              }}
                              variant={"ghost"}
                              size={"icon"}
                            >
                              <IconArrowUp aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              aria-label={`Move ${option.name || "option"} down`}
                              disabled={index === group.options.length - 1}
                              onClick={() => {
                                const next = [...group.options];
                                [next[index + 1], next[index]] = [next[index]!, next[index + 1]!];
                                patch({ options: next });
                              }}
                              variant={"ghost"}
                              size={"icon"}
                            >
                              <IconArrowDown aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              aria-label={`Remove ${option.name || "option"}`}
                              disabled={group.options.length <= 1}
                              onClick={() =>
                                patch({
                                  options: group.options.filter((entry) => entry.id !== option.id),
                                })
                              }
                              variant={"ghost"}
                              size={"icon"}
                            >
                              <IconTrash aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-body-medium text-muted-foreground">
                  Add a group to offer sizes, spice levels or extras for this item.
                </p>
              )}
              <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-border pt-5">
                {group && (
                  <Button
                    type="button"
                    onClick={() => setConfirm("delete")}
                    variant={"destructive"}
                  >
                    Delete group
                  </Button>
                )}
                <Button type="submit" disabled={!session || conflict || !ready}>
                  <IconCheck aria-hidden="true" />
                  Save groups
                </Button>
              </div>
            </NativeM3CardContent>
          </NativeM3Card>
          {groups.length > 0 && (
            <NativeM3Card variant={"outlined"}>
              <NativeM3CardContent>
                <AdminPanelHeading
                  title="Test the selection"
                  description="Preview the choices and price differences without creating an order."
                />
                <Button
                  type="button"
                  onClick={() =>
                    setSelections(
                      Object.fromEntries(
                        groups.map((entry) => [
                          entry.id,
                          entry.options
                            .filter((option) => option.default)
                            .map((option) => option.id),
                        ]),
                      ),
                    )
                  }
                  variant={"outline"}
                >
                  Use default choices
                </Button>
                <div className="mt-4 divide-y divide-border">
                  {groups.map((entry) => (
                    <fieldset key={entry.id} className="py-4">
                      <legend className="text-label-large font-semibold">
                        {entry.name || "Untitled group"}
                      </legend>
                      <p className="mt-1 text-body-small text-muted-foreground">
                        {entry.instruction}
                      </p>
                      {entry.options.map((option) => (
                        <label
                          key={option.id}
                          className="flex min-h-12 cursor-pointer items-center gap-3 text-body-medium"
                        >
                          <NativeM3Checkbox
                            checked={(selections[entry.id] ?? []).includes(option.id)}
                            onCheckedChange={(checked) =>
                              setSelections((current) => ({
                                ...current,
                                [entry.id]: checked
                                  ? entry.max === 1
                                    ? [option.id]
                                    : [...(current[entry.id] ?? []), option.id]
                                  : (current[entry.id] ?? []).filter((id) => id !== option.id),
                              }))
                            }
                          />
                          <span className="min-w-0 flex-1 wrap-anywhere">
                            {option.name || "Untitled option"}
                          </span>
                          +
                          <AdminValue
                            value={Number.isFinite(option.price) ? option.price : 0}
                            money
                          />
                        </label>
                      ))}
                    </fieldset>
                  ))}
                </div>
                <p className="border-t border-border pt-4 text-title-large font-bold">
                  Item total:{" "}
                  <AdminValue
                    value={(item?.price ?? 0) + (Number.isFinite(tested.price) ? tested.price : 0)}
                    money
                  />
                </p>
                {tested.errors.map((error) => (
                  <p key={error} className="mt-2 text-body-medium text-on-tertiary-container">
                    {error}
                  </p>
                ))}
              </NativeM3CardContent>
            </NativeM3Card>
          )}
        </form>
      </div>
      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirm === "delete"
                ? "Delete this option group?"
                : "Discard unsaved group changes?"}
            </DialogTitle>
            <DialogDescription>
              {confirm === "delete"
                ? "This removes the group from the unfinished form. Save groups to apply the change."
                : "The latest saved groups will replace your unfinished changes."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant={"outline"}></Button>}>Keep editing</DialogClose>
            <Button onClick={confirmAction} variant={"destructive"}>
              {confirm === "delete" ? "Delete group" : "Load latest groups"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
