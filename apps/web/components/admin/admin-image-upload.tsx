"use client";

import { useState } from "react";

import { Input } from "@workspace/ui/components/m3e/input";

import { readPreviewImage } from "@/lib/admin-image";

export function AdminImageUpload({
  onImage,
  logo = false,
}: {
  onImage: (src: string) => void;
  logo?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <div className="grid gap-2">
      <label className="grid gap-2 text-label-large font-semibold">
        {logo ? "Upload restaurant logo" : "Upload item photo"}
        <Input
          type="file"
          accept={
            logo
              ? "image/png,image/jpeg,image/webp,image/svg+xml"
              : "image/png,image/jpeg,image/webp"
          }
          disabled={busy}
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setBusy(true);
            setMessage("");
            try {
              onImage(await readPreviewImage(file, logo));
              setMessage("Image prepared. Save the form to publish it to this preview.");
            } catch (cause) {
              setMessage(
                cause instanceof Error
                  ? cause.message
                  : "Image could not be read. Choose another file.",
              );
            } finally {
              setBusy(false);
            }
          }}
        ></Input>
      </label>
      <p className="text-body-small text-muted-foreground">
        Up to 5 MB. Images are resized for browser preview storage.
      </p>
      <p role="status" className="text-body-medium">
        {busy ? "Preparing image…" : message}
      </p>
    </div>
  );
}
