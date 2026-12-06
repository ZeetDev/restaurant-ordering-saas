"use client";

import { useRef, useState } from "react";
import Image from "next/image";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { TextareaField } from "@workspace/ui/behavior/textarea-field";
import { Button } from "@workspace/ui/components/m3e/button";
// @icons notifications restaurant tune person water_drop note auto_awesome room_service group chat
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@workspace/ui/components/m3e/item";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/m3e/sheet";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  describeServiceRequest,
  type GuestService,
  type GuestServices,
  serviceArtworkPath,
  serviceNoteLimit,
  type ServiceRequestDrafts,
} from "@/lib/guest-services";

export function GuestServiceVisual({ service }: { service: GuestService }) {
  const [failed, setFailed] = useState<string>();
  const image = service.image ?? (service.artwork && serviceArtworkPath(service.artwork));
  return image && failed !== image ? (
    <Image
      src={image}
      alt=""
      width={40}
      height={40}
      className="object-contain"
      onError={() => setFailed(image)}
    />
  ) : (
    <Icon name={service.icon ?? "room_service"} className="text-primary" />
  );
}

export function GuestServiceCatalog({
  catalog,
  drafts: savedDrafts,
  updateDrafts,
  initialServiceId,
  showToStaff = false,
  send,
}: {
  catalog: GuestServices;
  drafts?: ServiceRequestDrafts;
  updateDrafts?: (change: (drafts: ServiceRequestDrafts) => ServiceRequestDrafts) => void;
  initialServiceId?: string;
  showToStaff?: boolean;
  send: (service: GuestService, request: { label: string; message: string }) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState(initialServiceId);
  const [detailsOpen, setDetailsOpen] = useState(!!initialServiceId);
  const [localDrafts, setLocalDrafts] = useState<ServiceRequestDrafts>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const { feedback } = useHaptics();
  const drafts = savedDrafts ?? localDrafts;
  const setDrafts = updateDrafts ?? setLocalDrafts;
  const active = catalog.services.find((service) => service.id === editingId);
  const details = active ? (drafts[active.id] ?? "") : "";

  async function submit(service: GuestService) {
    const request = describeServiceRequest(service, details);
    if (!request || submitting.current) return;
    submitting.current = true;
    setSending(true);
    setError("");
    feedback("tap");
    try {
      await send(service, request);
      if (!showToStaff)
        setDrafts((current) =>
          Object.fromEntries(Object.entries(current).filter(([key]) => key !== service.id)),
        );
      setDetailsOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn’t send your request. Try again.");
      feedback("error");
    } finally {
      submitting.current = false;
      setSending(false);
    }
  }

  if (!catalog.enabled || !catalog.services.length)
    return (
      <Typography variant="B2" tone="muted" className="rounded-2xl bg-surface-container-low p-4">
        No online requests are available. Please speak with our team.
      </Typography>
    );

  return (
    <>
      <ul className="grid gap-3 min-[620px]:grid-cols-2">
        {catalog.services.map((service) => (
          <li key={service.id}>
            <Item
              variant="muted"
              render={
                <button
                  type="button"
                  aria-haspopup="dialog"
                  disabled={sending}
                  onClick={(event) => {
                    trigger.current = event.currentTarget;
                    setEditingId(service.id);
                    setDetailsOpen(true);
                    setError("");
                    feedback("selection");
                  }}
                />
              }
            >
              <ItemMedia>
                <GuestServiceVisual service={service} />
              </ItemMedia>
              <ItemContent>
                <ItemTitle className="text-start wrap-anywhere">{service.name}</ItemTitle>
              </ItemContent>
              <Icon name="chevron_right" />
            </Item>
          </li>
        ))}
      </ul>
      <Sheet
        open={detailsOpen && !!active}
        onOpenChange={(open) => {
          if (!open && !submitting.current) setDetailsOpen(false);
        }}
      >
        {active && (
          <SheetContent
            side="bottom"
            initialFocus={title}
            finalFocus={trigger}
            className="mx-auto max-h-[90dvh] max-w-205 overflow-y-auto pb-[env(safe-area-inset-bottom)]"
          >
            <SheetHeader>
              <SheetTitle ref={title} tabIndex={-1} className="pe-10 wrap-anywhere outline-none">
                {active.name}
              </SheetTitle>
            </SheetHeader>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit(active);
              }}
            >
              <div className="space-y-3 px-6">
                <TextareaField
                  label="Request details"
                  optional
                  placeholder={active.placeholder}
                  value={details}
                  rows={3}
                  maxLength={serviceNoteLimit}
                  leftIcon={<Icon name="note" />}
                  disabled={sending}
                  onChange={(event) => {
                    const message = event.target.value;
                    setDrafts((current) => ({ ...current, [active.id]: message }));
                    setError("");
                  }}
                />
                {error && (
                  <Typography role="alert" variant="B2" tone="error">
                    {error}
                  </Typography>
                )}
              </div>
              <SheetFooter>
                <Button type="submit" disabled={sending} aria-busy={sending}>
                  {sending
                    ? "Sending request…"
                    : showToStaff
                      ? "Show request to staff"
                      : "Send request"}
                </Button>
              </SheetFooter>
            </form>
          </SheetContent>
        )}
      </Sheet>
    </>
  );
}
