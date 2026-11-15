"use client";

import { useState } from "react";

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
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";

import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { AdminConfigurationEditor } from "./admin-configuration-editor";
import { AdminConfirm } from "./admin-confirm";
import { AdminMenuNav } from "./admin-menu-nav";
import { AdminPanelHeading, AdminRule, AdminValue } from "./admin-ui";

export function AdminCategories() {
  const state = useRestaurantPreview();
  const [remove, setRemove] = useState<string | null>(null);
  return (
    <div className="grid min-w-0 gap-6">
      <AdminMenuNav active="categories" />
      <AdminConfigurationEditor
        kind="categories"
        title="Category setup"
        description="Save category names, descriptions, visibility and order to the shared customer menu preview. Move items before deleting a populated category."
        preview={(value) => (
          <NativeM3Card variant={"outlined"}>
            <NativeM3CardContent>
              <AdminPanelHeading
                title="Category layout preview"
                description="Visible categories in their saved display order."
              />
              <ol className="divide-y divide-border">
                {value
                  .filter((row) => row.visible)
                  .map((row) => (
                    <li key={row.id} className="py-4">
                      <p className="text-title-large font-bold wrap-anywhere">
                        {row.name || "Unnamed category"}
                      </p>
                      {row.description && (
                        <p className="mt-2 text-body-medium wrap-anywhere text-muted-foreground">
                          {row.description}
                        </p>
                      )}
                      <p className="mt-2 text-body-small text-muted-foreground">
                        <AdminValue
                          value={state.menu.items.filter((item) => item.category === row.id).length}
                        />{" "}
                        currently assigned items
                      </p>
                    </li>
                  ))}
              </ol>
              {!value.some((row) => row.visible) && (
                <NativeM3Alert variant={"tertiary"} role={"status"}>
                  <NativeM3AlertDescription>
                    Keep at least one category visible before saving the layout.
                  </NativeM3AlertDescription>
                </NativeM3Alert>
              )}
              <Button nativeButton={false} render={<Link href="/admin/menu" />} variant={"outline"}>
                Open published menu items
              </Button>
            </NativeM3CardContent>
          </NativeM3Card>
        )}
      >
        {(value, onChange, errors) => (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-body-medium">
                <AdminValue value={value.length} /> proposed categories
              </p>
              <Button
                type="button"
                disabled={value.length >= 30}
                onClick={() =>
                  onChange([
                    ...value,
                    {
                      id: `category-${crypto.randomUUID()}`,
                      name: `New category ${value.length + 1}`,
                      description: "",
                      visible: true,
                    },
                  ])
                }
                variant={"outline"}
              >
                <Icon name="add" aria-hidden="true" />
                Add category
              </Button>
            </div>
            {errors.categories && (
              <p id="setup-categories-error" className="text-body-medium text-on-error-container">
                {errors.categories}
              </p>
            )}
            <ol
              id="setup-categories"
              tabIndex={-1}
              aria-invalid={!!errors.categories || undefined}
              aria-describedby={errors.categories ? "setup-categories-error" : undefined}
              className="grid min-w-0 gap-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {value.map((row, index) => {
                const count = state.menu.items.filter((item) => item.category === row.id).length;
                return (
                  <li key={row.id} className="grid min-w-0 gap-4 border-b border-border pb-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-title-large font-bold wrap-anywhere">
                        {row.name || "Unnamed category"}
                      </h3>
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
                                  : "default")(row.visible ? "info" : "neutral")}
                      >
                        {row.visible ? "Visible in draft" : "Hidden in draft"}
                      </Badge>
                    </div>
                    <label className="grid gap-2 text-label-large font-semibold">
                      Category name
                      <Input
                        id={`setup-category-${row.id}-name`}
                        aria-invalid={!!errors[`category-${row.id}-name`] || undefined}
                        aria-describedby={
                          errors[`category-${row.id}-name`]
                            ? `category-${row.id}-name-error`
                            : undefined
                        }
                        value={row.name}
                        maxLength={60}
                        onChange={(event) =>
                          onChange(
                            value.map((entry) =>
                              entry.id === row.id ? { ...entry, name: event.target.value } : entry,
                            ),
                          )
                        }
                      ></Input>
                      {errors[`category-${row.id}-name`] && (
                        <span
                          id={`category-${row.id}-name-error`}
                          className="text-body-small text-on-error-container"
                        >
                          {errors[`category-${row.id}-name`]}
                        </span>
                      )}
                    </label>
                    <label className="grid gap-2 text-label-large font-semibold">
                      Description · optional
                      <Input
                        id={`setup-category-${row.id}-description`}
                        aria-invalid={!!errors[`category-${row.id}-description`] || undefined}
                        aria-describedby={
                          errors[`category-${row.id}-description`]
                            ? `category-${row.id}-description-error`
                            : undefined
                        }
                        value={row.description}
                        maxLength={140}
                        onChange={(event) =>
                          onChange(
                            value.map((entry) =>
                              entry.id === row.id
                                ? { ...entry, description: event.target.value }
                                : entry,
                            ),
                          )
                        }
                      ></Input>
                      {errors[`category-${row.id}-description`] && (
                        <span
                          id={`category-${row.id}-description-error`}
                          className="text-body-small text-on-error-container"
                        >
                          {errors[`category-${row.id}-description`]}
                        </span>
                      )}
                    </label>
                    <AdminRule
                      label="Show on customer menu"
                      description="Saving updates category visibility across the shared menu preview."
                      checked={row.visible}
                      onChange={(visible) =>
                        onChange(
                          value.map((entry) =>
                            entry.id === row.id ? { ...entry, visible } : entry,
                          ),
                        )
                      }
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        aria-label={`Move ${row.name || "category"} up`}
                        disabled={index === 0}
                        onClick={() => {
                          const next = [...value];
                          [next[index - 1], next[index]] = [next[index]!, next[index - 1]!];
                          onChange(next);
                        }}
                        variant={"outline"}
                        size={"icon"}
                      >
                        <Icon name="arrow_upward" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        aria-label={`Move ${row.name || "category"} down`}
                        disabled={index === value.length - 1}
                        onClick={() => {
                          const next = [...value];
                          [next[index + 1], next[index]] = [next[index]!, next[index + 1]!];
                          onChange(next);
                        }}
                        variant={"outline"}
                        size={"icon"}
                      >
                        <Icon name="arrow_downward" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        disabled={count > 0 || value.length <= 1}
                        onClick={() => setRemove(row.id)}
                        variant={"outline"}
                      >
                        Remove category
                      </Button>
                      <span className="text-body-small text-muted-foreground">
                        <AdminValue value={count} /> published items
                        {count > 0 ? " · hide instead of removing" : ""}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
            <AdminConfirm
              open={remove !== null}
              onOpenChange={(open) => {
                if (!open) setRemove(null);
              }}
              title="Remove this category?"
              description="Remove this empty category from the shared menu preview when you save the form. Categories containing items cannot be removed."
              action="Remove category"
              destructive
              onConfirm={() => {
                onChange(value.filter((row) => row.id !== remove));
                setRemove(null);
              }}
            />
          </>
        )}
      </AdminConfigurationEditor>
    </div>
  );
}
