"use client";

import { useRef, useState } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/m3e/alert-dialog";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/m3e/item";
import { Label } from "@workspace/ui/components/m3e/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { readPreviewImage } from "@/lib/admin-image";
import type { MenuCategoryChange } from "@/lib/business-setup";
import {
  defaultServicePlaceholder,
  type GuestService,
  guestServiceSchema,
  maxGuestServices,
  minGuestServices,
  serviceArtwork,
  serviceIcons,
  serviceNoteLimit,
} from "@/lib/guest-services";
import type { ManualSetup } from "@/lib/manual-setup-preview";

import { GuestServiceVisual } from "@/components/customer/guest-service-catalog";

import { guestServiceTemplates } from "@/data/static/guest-services";

import { BusinessMenuCategoryField } from "./business-menu-category-field";
import { OwnerField, SetupValue } from "./owner-setup-fields";

const servicePresets = new Map(
  guestServiceTemplates.map((service) => [service.name.toLowerCase(), service]),
);

const visuals = [
  ...serviceArtwork.map((artwork) => ({
    value: `image:${artwork}`,
    label: `Sticker · ${artwork}`,
    artwork,
    icon: "room_service" as const,
  })),
  ...serviceIcons.map((icon) => ({
    value: `icon:${icon}`,
    label: `Icon · ${icon.replaceAll("_", " ")}`,
    artwork: null,
    icon,
  })),
];

export function ManualGuestServices({
  value,
  update,
  errors,
}: {
  value: ManualSetup;
  update: (change: (value: ManualSetup) => ManualSetup) => void;
  errors: Record<string, string>;
}) {
  const { feedback } = useHaptics();
  const [draft, setDraft] = useState<GuestService>();
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");
  const [preparingImage, setPreparingImage] = useState(false);
  const [remove, setRemove] = useState<GuestService>();
  const addButton = useRef<HTMLButtonElement>(null);
  const editorTrigger = useRef<HTMLButtonElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const imageJob = useRef<symbol | undefined>(undefined);
  const catalog = value.guestServices;
  const editing = catalog.services.some((service) => service.id === draft?.id);
  const savedNames = new Set(catalog.services.map((service) => service.name.toLowerCase()));
  const serviceNameGroups = [
    {
      label: "",
      items: guestServiceTemplates
        .filter((service) => !savedNames.has(service.name.toLowerCase()))
        .map((service) => service.name),
    },
    {
      label: "Custom services",
      items: catalog.services.map((service) => service.name),
      custom: true,
    },
  ];

  async function changeSavedServices({ from, to, order }: MenuCategoryChange) {
    const service = catalog.services.find((entry) => entry.name === from);
    if (from && !service) return false;
    if (service && to === null) {
      setRemove(service);
      return true;
    }
    update((current) => {
      const entries = current.guestServices.services.map((entry) =>
        entry.id === service?.id && to ? { ...entry, name: to } : entry,
      );
      const byName = new Map(entries.map((entry) => [entry.name, entry]));
      const services = order.flatMap((name) => {
        const entry = byName.get(name);
        byName.delete(name);
        return entry ? [entry] : [];
      });
      return {
        ...current,
        guestServices: { ...current.guestServices, services: [...services, ...byName.values()] },
      };
    });
    if (service && to) {
      setDraft((current) => (current?.id === service.id ? { ...current, name: to } : current));
      setError("");
    }
    feedback("success");
    return true;
  }

  function save() {
    if (imageJob.current) return;
    if (!editing && catalog.services.length >= maxGuestServices) {
      setError(`You can add up to ${maxGuestServices} guest services.`);
      feedback("error");
      return;
    }
    const result = guestServiceSchema.safeParse(draft);
    if (!result.success) {
      setError(!draft?.name.trim() ? "Enter a service name." : "Enter an example for guests.");
      feedback("error");
      return;
    }
    const service = result.data;
    if (
      catalog.services.some(
        (entry) =>
          entry.id !== service.id && entry.name.toLowerCase() === service.name.toLowerCase(),
      )
    ) {
      setError("A service with that name already exists.");
      feedback("error");
      return;
    }
    update((current) => {
      const { services, enabled } = current.guestServices;
      return {
        ...current,
        guestServices: {
          enabled: enabled || (current.tableService && services.length === 0),
          services: editing
            ? services.map((entry) => (entry.id === service.id ? service : entry))
            : [...services, service],
        },
      };
    });
    closeEditor();
    feedback("success");
  }

  function closeEditor() {
    imageJob.current = undefined;
    setPreparingImage(false);
    setImageError("");
    setDraft(undefined);
  }

  async function prepareImage(file: File) {
    const job = Symbol();
    imageJob.current = job;
    setPreparingImage(true);
    setImageError("");
    feedback("tap");
    try {
      const image = await readPreviewImage(file, false, 160);
      if (imageJob.current !== job) return;
      setDraft((current) => current && { ...current, image });
      feedback("success");
    } catch (cause) {
      if (imageJob.current !== job) return;
      setImageError(
        cause instanceof Error && cause.name !== "EncodingError"
          ? cause.message
          : "Couldn’t read this image. Choose a PNG, JPG or WebP file.",
      );
      feedback("error");
    } finally {
      if (imageJob.current === job) {
        imageJob.current = undefined;
        setPreparingImage(false);
      }
    }
  }

  return (
    <div className="space-y-6">
      {!value.tableService && (
        <Typography variant="B2" tone="muted">
          Enable table service to accept requests from guests.
        </Typography>
      )}
      {errors.guestServices && (
        <Typography variant="B2" tone="error" role="alert">
          {errors.guestServices}
        </Typography>
      )}
      <section aria-labelledby="owner-services-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Typography as="h2" variant="S1" id="owner-services-title">
            Your services
          </Typography>
          <Button
            ref={addButton}
            type="button"
            variant="tonal"
            disabled={catalog.services.length >= maxGuestServices}
            onClick={(event) => {
              editorTrigger.current = event.currentTarget;
              setDraft({
                id: crypto.randomUUID(),
                name: "",
                icon: "room_service",
                artwork: null,
                placeholder: "",
              });
              setError("");
              feedback("tap");
            }}
          >
            <Icon name="add" />
            Add service
          </Button>
        </div>
        {!errors.guestServices && (
          <Typography variant="B2" tone="muted" role="status">
            <SetupValue value={catalog.services.length} /> / {maxGuestServices} services
            {value.tableService && catalog.services.length < minGuestServices
              ? ` · Add at least ${minGuestServices} to continue`
              : null}
          </Typography>
        )}
        {catalog.services.length ? (
          <ul className="space-y-2">
            {catalog.services.map((service) => (
              <li key={service.id}>
                <Item variant="muted">
                  <ItemMedia>
                    <GuestServiceVisual service={service} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="wrap-anywhere">{service.name}</ItemTitle>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      type="button"
                      variant="text"
                      aria-label={`Edit ${service.name}`}
                      onClick={(event) => {
                        editorTrigger.current = event.currentTarget;
                        setDraft(service);
                        setError("");
                        feedback("tap");
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${service.name}`}
                      onClick={() => {
                        setRemove(service);
                        feedback("tap");
                      }}
                    >
                      <Icon name="delete" />
                    </Button>
                  </ItemActions>
                </Item>
              </li>
            ))}
          </ul>
        ) : (
          <Typography
            variant="B2"
            tone="muted"
            className="rounded-2xl bg-surface-container-low p-4"
          >
            No services added yet.
          </Typography>
        )}
      </section>
      <Dialog
        open={!!draft}
        onOpenChange={(open) => {
          if (!open) closeEditor();
        }}
      >
        {draft && (
          <DialogContent finalFocus={editorTrigger}>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit service" : "Add service"}</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="guest-service-name">Service name</Label>
                <BusinessMenuCategoryField
                  id="guest-service-name"
                  kind="service"
                  groups={serviceNameGroups}
                  value={draft.name}
                  disabled={preparingImage}
                  leadingIcon={null}
                  placeholder="Find or add a service"
                  onChange={changeSavedServices}
                  onSelect={(name) => {
                    const existing = catalog.services.find((service) => service.name === name);
                    if (existing) {
                      setDraft(existing);
                      setImageError("");
                      setError("");
                      feedback("selection");
                      return;
                    }
                    const preset = servicePresets.get(name.toLowerCase());
                    setDraft(
                      (current) =>
                        current && {
                          ...current,
                          name,
                          icon: preset?.icon ?? current.icon,
                          placeholder: current.placeholder.trim()
                            ? current.placeholder
                            : (preset?.placeholder ?? ""),
                        },
                    );
                    setError("");
                    feedback("selection");
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guest-service-visual">Image or icon</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-0 flex-1 basis-44">
                    <Select
                      items={visuals}
                      disabled={preparingImage}
                      value={
                        draft.image
                          ? null
                          : draft.artwork
                            ? `image:${draft.artwork}`
                            : `icon:${draft.icon}`
                      }
                      onValueChange={(selected) => {
                        const visual = visuals.find((entry) => entry.value === selected);
                        if (visual) {
                          setDraft({
                            ...draft,
                            image: undefined,
                            artwork: visual.artwork,
                            icon: visual.icon,
                          });
                          setImageError("");
                          feedback("selection");
                        }
                      }}
                    >
                      <SelectTrigger
                        id="guest-service-visual"
                        className="w-full"
                        leadingIcon={<Icon name={draft.artwork ? "image" : draft.icon} />}
                      >
                        <SelectValue
                          placeholder={draft.image ? "Built-in visual" : "Choose a visual"}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {visuals.map((entry) => (
                          <SelectItem key={entry.value} value={entry.value}>
                            {entry.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    type="button"
                    variant="outlined"
                    className="grow"
                    disabled={preparingImage}
                    aria-busy={preparingImage}
                    aria-describedby={imageError ? "guest-service-image-error" : undefined}
                    onClick={() => imageInput.current?.click()}
                  >
                    <Icon name="upload" />
                    {preparingImage
                      ? "Preparing image…"
                      : draft.image
                        ? "Replace image"
                        : "Upload image"}
                  </Button>
                </div>
                {draft.image && (
                  <div className="flex flex-wrap items-center gap-2">
                    <GuestServiceVisual service={draft} />
                    <Button
                      type="button"
                      variant="text"
                      disabled={preparingImage}
                      onClick={() => {
                        setDraft({ ...draft, image: undefined });
                        setImageError("");
                        feedback("selection");
                      }}
                    >
                      Remove image
                    </Button>
                  </div>
                )}
                <Input
                  id="guest-service-image"
                  ref={imageInput}
                  type="file"
                  className="hidden"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (file) void prepareImage(file);
                  }}
                />
                {imageError && (
                  <Typography id="guest-service-image-error" variant="B2" tone="error" role="alert">
                    {imageError}
                  </Typography>
                )}
              </div>
              <OwnerField
                id="guest-service-placeholder"
                label="Guest placeholder"
                multiline
                placeholder={defaultServicePlaceholder}
                maxLength={serviceNoteLimit}
                leftIcon={<Icon name="note" />}
                value={draft.placeholder}
                onChange={(event) => {
                  setDraft({ ...draft, placeholder: event.target.value });
                  setError("");
                }}
              />
              {error && (
                <Typography variant="B2" tone="error" role="alert">
                  {error}
                </Typography>
              )}
              <DialogFooter>
                <Button type="button" variant="text" onClick={closeEditor}>
                  Cancel
                </Button>
                <Button type="submit" disabled={preparingImage}>
                  Save service
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
      <AlertDialog
        open={!!remove}
        onOpenChange={(open) => {
          if (!open) setRemove(undefined);
        }}
      >
        <AlertDialogContent
          finalFocus={() =>
            draft ? document.getElementById("guest-service-name") : addButton.current
          }
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {remove?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Guests will no longer see this service.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                update((current) => {
                  const services = current.guestServices.services.filter(
                    (service) => service.id !== remove?.id,
                  );
                  return {
                    ...current,
                    guestServices: {
                      enabled: services.length > 0 && current.guestServices.enabled,
                      services,
                    },
                  };
                });
                setDraft((current) => (current?.id === remove?.id ? undefined : current));
                setRemove(undefined);
                feedback("success");
              }}
            >
              Remove service
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
