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
import { LoadingIndicator } from "@workspace/ui/components/m3e/loading-indicator";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { TextField } from "@workspace/ui/components/m3e/text-field";

export function M3eShowcase() {
  const [notifications, setNotifications] = useState(true);
  const [checked, setChecked] = useState(false);
  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-2">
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
