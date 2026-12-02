import { useRef, useState } from "react";
import Image from "next/image";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { SortableList, useSortableListItem } from "@workspace/ui/behavior/sortable-list";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@workspace/ui/components/m3e/attachment";
import { Card, CardContent, CardDescription, CardHeader } from "@workspace/ui/components/m3e/card";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { maxMenuPhotos } from "@/lib/business-setup";

function PhotoRow({
  id,
  src,
  index,
  count,
  disabled,
  onMove,
  onRemove,
}: {
  id: string;
  src: string;
  index: number;
  count: number;
  disabled: boolean;
  onMove: (id: string, index: number) => boolean;
  onRemove: (index: number) => void;
}) {
  const { ref, handleRef, isDragSource } = useSortableListItem(id, index);
  const label = index === 0 ? "Cover photo" : `Photo ${index + 1}`;

  return (
    <li
      ref={ref}
      data-dragging={isDragSource || undefined}
      className="min-w-0 data-dragging:opacity-70"
    >
      <Attachment state="done" className="w-full">
        {count > 1 && (
          <AttachmentAction
            ref={handleRef}
            type="button"
            disabled={disabled}
            className="cursor-grab touch-none active:cursor-grabbing"
            aria-label={`Drag ${label}`}
            aria-describedby="setup-photo-order"
          >
            <Icon name="drag_indicator" aria-hidden="true" />
          </AttachmentAction>
        )}
        <AttachmentMedia variant="image">
          <Image src={src} alt="" fill sizes="40px" draggable={false} />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>
            {index === 0 ? (
              label
            ) : (
              <>
                Photo <SlidingNumber value={index + 1} />
              </>
            )}
          </AttachmentTitle>
        </AttachmentContent>
        <AttachmentActions>
          {count > 1 && (
            <>
              <AttachmentAction
                type="button"
                disabled={disabled || index === 0}
                focusableWhenDisabled
                aria-label={`Move ${label} earlier`}
                onClick={() => onMove(id, index - 1)}
              >
                <Icon name="arrow_upward" aria-hidden="true" />
              </AttachmentAction>
              <AttachmentAction
                type="button"
                disabled={disabled || index === count - 1}
                focusableWhenDisabled
                aria-label={`Move ${label} later`}
                onClick={() => onMove(id, index + 1)}
              >
                <Icon name="arrow_downward" aria-hidden="true" />
              </AttachmentAction>
            </>
          )}
          <AttachmentAction
            type="button"
            disabled={disabled}
            aria-label={`Remove ${label}`}
            onClick={() => onRemove(index)}
          >
            <Icon name="close" aria-hidden="true" />
          </AttachmentAction>
        </AttachmentActions>
      </Attachment>
    </li>
  );
}

export function BusinessMenuPhotos({
  photos,
  disabled,
  preparing,
  error,
  onSelect,
  onChange,
}: {
  photos: string[];
  disabled: boolean;
  preparing: boolean;
  error?: string;
  onSelect: (files: File[]) => void;
  onChange: (photos: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const limitReached = photos.length >= maxMenuPhotos;
  const occurrences = new Map<string, number>();
  const rows = photos.map((src) => {
    const occurrence = (occurrences.get(src) ?? 0) + 1;
    occurrences.set(src, occurrence);
    return { src, id: `${occurrence}:${src}` };
  });

  function move(id: string, to: number) {
    const from = rows.findIndex((row) => row.id === id);
    const photo = photos[from];
    if (disabled || !photo || from === to || to < 0 || to >= photos.length) return false;
    const reordered = photos.slice();
    reordered.splice(from, 1);
    reordered.splice(to, 0, photo);
    onChange(reordered);
    setAnnouncement(
      to === 0
        ? `Photo ${from + 1} is now the cover.`
        : `Photo ${from + 1} moved to position ${to + 1}.`,
    );
    return true;
  }

  function remove(index: number) {
    if (disabled) return;
    onChange(photos.filter((_, position) => position !== index));
    setAnnouncement(
      index === 0 && photos.length > 1
        ? "Cover removed. The next photo is now the cover."
        : "Photo removed.",
    );
  }

  return (
    <Card variant="outlined" className="min-w-0">
      <CardHeader>
        <Typography as="h3" variant="S2">
          Item photos
        </Typography>
        <CardDescription id="setup-photo-order">
          Add up to {maxMenuPhotos} photos. Guests see the first photo as the cover.
        </CardDescription>
      </CardHeader>
      <CardContent className="@container/photos grid gap-3">
        {photos.length > 0 && (
          <SortableList onMove={move}>
            <ol
              aria-label="Item photo order"
              className="grid gap-2 @min-[40rem]/photos:grid-cols-2"
            >
              {rows.map(({ src, id }, index) => (
                <PhotoRow
                  key={id}
                  id={id}
                  src={src}
                  index={index}
                  count={photos.length}
                  disabled={disabled}
                  onMove={move}
                  onRemove={remove}
                />
              ))}
            </ol>
          </SortableList>
        )}
        <span className="sr-only" role="status">
          {announcement}
        </span>
        {(!limitReached || preparing) && (
          <Attachment state={preparing ? "processing" : "idle"} className="w-full">
            <AttachmentMedia>
              <Icon name="image" aria-hidden="true" />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle id="setup-photo-action">
                {preparing ? "Preparing photos…" : "Add photos"}
              </AttachmentTitle>
            </AttachmentContent>
            <AttachmentTrigger
              id="setup-galleryImages"
              disabled={disabled || limitReached}
              aria-labelledby="setup-photo-action"
              aria-describedby={error ? "setup-photo-error" : "setup-photo-formats"}
              onClick={() => input.current?.click()}
            />
          </Attachment>
        )}
        <Input
          ref={input}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          disabled={disabled || limitReached}
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            if (files.length) onSelect(files);
          }}
        />
        {error ? (
          <Attachment id="setup-photo-error" state="error" role="alert" className="w-full">
            <AttachmentMedia>
              <Icon name="error" aria-hidden="true" />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>Item photos</AttachmentTitle>
              <AttachmentDescription className="whitespace-normal">{error}</AttachmentDescription>
            </AttachmentContent>
          </Attachment>
        ) : (
          <Typography variant="Caption" tone="muted" id="setup-photo-formats">
            Optional. PNG, JPEG or WebP, up to 5 MB each. A 4:3 photo fits best.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
