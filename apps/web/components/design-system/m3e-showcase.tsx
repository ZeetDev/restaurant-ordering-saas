"use client";

import { useState } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/m3e/card";
import { Checkbox } from "@workspace/ui/components/m3e/checkbox";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { IconPicker } from "@workspace/ui/components/m3e/icon-picker";
import { Input } from "@workspace/ui/components/m3e/input";
import { Label } from "@workspace/ui/components/m3e/label";
import { LoadingIndicator } from "@workspace/ui/components/m3e/loading-indicator";
import { MultiSelect } from "@workspace/ui/components/m3e/multi-select";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { TextField } from "@workspace/ui/components/m3e/text-field";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { multiSelectDemoOptions } from "@/data/static/multi-select";

export function M3eShowcase() {
  const [notifications, setNotifications] = useState(true);
  const [checked, setChecked] = useState(false);
  const [tags, setTags] = useState<string[]>(["Vegetarian", "Spicy"]);
  const [tagOptions, setTagOptions] = useState(multiSelectDemoOptions);
  const [requiredTags, setRequiredTags] = useState<string[]>([]);
  const [categoryIcon, setCategoryIcon] = useState<string | null>(
    "material-symbols:local-cafe-rounded",
  );
  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-2">
      <section id="icon-picker" className="lg:col-span-2" aria-labelledby="icon-picker-title">
        <Typography as="h2" variant="H2" id="icon-picker-title">
          Icon picker
        </Typography>
        <Typography className="mt-2" tone="muted">
          Search and preview Material Symbols Rounded.
        </Typography>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-container p-4 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
              <Icon name={categoryIcon ?? "hide_image"} size={28} />
            </div>
            <div className="min-w-0" aria-live="polite">
              <Typography variant="S2">Menu category icon</Typography>
              <Typography as="p" variant="Code" tone="muted" className="mt-1 wrap-anywhere">
                {categoryIcon ?? "No icon selected"}
              </Typography>
            </div>
          </div>
          <IconPicker
            label="Menu category icon"
            value={categoryIcon}
            onValueChange={setCategoryIcon}
          />
        </div>
      </section>
      <section id="multi-select" className="lg:col-span-2" aria-labelledby="multi-select-title">
        <h2 id="multi-select-title" className="text-headline-small">
          Multi-select tags
        </h2>
        <p className="mt-3 text-body-large text-on-surface-variant">
          Create and select tags. Drag the left handle to reorder, or open a tag’s menu to rename,
          color or delete it.
        </p>
        <div className="mt-6 grid items-start gap-6 sm:grid-cols-2">
          <MultiSelect
            label="Tags"
            options={tagOptions}
            onOptionsChange={setTagOptions}
            onCreateOption={(label) => setTagOptions((previous) => [...previous, label])}
            value={tags}
            onValueChange={setTags}
            maxSelected={8}
            description="Removing a chip detaches it. Delete tag removes it from this demo’s options. Clear search before reordering."
          />
          <MultiSelect
            label="Disabled tags"
            options={multiSelectDemoOptions}
            value={["Vegetarian", "Spicy"]}
            onValueChange={() => {}}
            disabled
          />
          <MultiSelect
            label="Read-only tags"
            options={multiSelectDemoOptions}
            value={["Seasonal"]}
            onValueChange={() => {}}
            readOnly
          />
          <MultiSelect
            label="Tags with an error"
            options={multiSelectDemoOptions}
            value={requiredTags}
            onValueChange={setRequiredTags}
            error={requiredTags.length ? undefined : "Choose at least one tag."}
            required
            creatable={false}
          />
        </div>
      </section>
      <section className="lg:col-span-2" aria-labelledby="m3e-input-icons">
        <h2 id="m3e-input-icons" className="text-headline-small">
          Input icons
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {(["outlined", "filled"] as const).flatMap((variant) =>
            (["default", "sm"] as const).flatMap((size) =>
              (["none", "left", "right", "both"] as const).map((placement) => {
                const id = `input-${variant}-${size}-${placement}`;
                return (
                  <div key={id} className="grid content-start gap-2">
                    <Label htmlFor={id}>
                      {variant} · {size} · {placement}
                    </Label>
                    <Input
                      id={id}
                      variant={variant}
                      size={size}
                      placeholder="alex@example.com"
                      leftIcon={
                        placement === "left" || placement === "both" ? (
                          <Icon name="mail" />
                        ) : undefined
                      }
                      rightIcon={
                        placement === "right" || placement === "both" ? (
                          <Icon name="check" />
                        ) : undefined
                      }
                    />
                  </div>
                );
              }),
            ),
          )}
        </div>
      </section>
      <section aria-labelledby="m3e-actions">
        <h2 id="m3e-actions" className="text-headline-small">
          Actions and feedback
        </h2>
        <p className="mt-3 text-body-large text-on-surface-variant">
          Press a button to see Material&apos;s shape change and ripple.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button>Filled action</Button>
          <Button variant={"secondary"}>Tonal action</Button>
          <Button variant={"outline"}>Outlined action</Button>
          <Button variant={"ghost"}>Text action</Button>
          <Button disabled>Unavailable</Button>
          <Button disabled aria-busy>
            Processing
          </Button>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <LoadingIndicator aria-label="Loading preview"></LoadingIndicator>
          <span className="text-body-medium text-on-surface-variant">
            Expressive loading indicator
          </span>
        </div>
        <div className="mt-6">
          <Dialog>
            <DialogTrigger render={<Button variant={"outline"}></Button>}>
              Open dialog preview
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Material dialog</DialogTitle>
                <DialogDescription>
                  This preview uses the shared M3E dialog. Close it with Escape or the close button.
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </div>
      </section>
      <section aria-labelledby="m3e-fields">
        <h2 id="m3e-fields" className="text-headline-small">
          Fields and selection
        </h2>
        <div className="mt-6 grid gap-6">
          <TextField
            label="Restaurant name"
            defaultValue="Spice Garden"
            supportingText="Outlined field with a floating label."
          ></TextField>
          <TextField label="Kitchen note" variant="filled" placeholder="Add a note"></TextField>
          <label className="flex min-h-12 items-center gap-5 text-body-large">
            <Checkbox checked={checked} onCheckedChange={setChecked}></Checkbox>
            Include cutlery
          </label>
          <label className="flex min-h-12 items-center justify-between gap-5 text-body-large">
            Service notifications
            <Switch checked={notifications} onCheckedChange={setNotifications} icons></Switch>
          </label>
          <div className="flex flex-wrap gap-2" aria-label="Example filters">
            <FilterChip size="md">Vegetarian</FilterChip>
            <FilterChip size="md">Popular</FilterChip>
            <FilterChip size="md">Quick bites</FilterChip>
          </div>
        </div>
      </section>
      <section className="lg:col-span-2" aria-labelledby="m3e-surfaces">
        <h2 id="m3e-surfaces" className="text-headline-small">
          Surfaces and navigation
        </h2>
        <Tabs defaultValue="filled">
          <TabsList aria-label="Surface examples">
            <TabsTrigger value="filled">Filled</TabsTrigger>
            <TabsTrigger value="outlined">Outlined</TabsTrigger>
            <TabsTrigger value="elevated">Elevated</TabsTrigger>
          </TabsList>
          {(["filled", "outlined", "elevated"] as const).map((variant) => (
            <TabsContent key={variant} value={variant}>
              <Card variant={variant}>
                <CardHeader>
                  <CardTitle>Ready for the next service</CardTitle>
                </CardHeader>
                <CardContent>
                  The same Material color roles, typography, and shapes apply across customer
                  ordering and every staff workspace.
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}
