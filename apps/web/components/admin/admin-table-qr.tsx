"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
import QRCode from "qrcode";

import { tableQrPath } from "@/lib/admin-setup";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { AdminActivityBadge } from "./admin-activity";

export function AdminTableQr({
  number,
  name,
  downloadable = false,
  tools = false,
}: {
  number: number;
  name?: string;
  downloadable?: boolean;
  tools?: boolean;
}) {
  const [code, setCode] = useState<{ number: number; image: string; url: string } | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    let active = true;
    const url = new URL(tableQrPath(number), window.location.origin).href;
    QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 4, width: 320 }).then(
      (image) => {
        if (active) {
          setCode({ number, image, url });
          setError(false);
        }
      },
      () => {
        if (active) setError(true);
      },
    );
    return () => {
      active = false;
    };
  }, [number, attempt]);
  const state = useRestaurantPreview();
  function downloaded() {
    restaurantPreview.dispatch({
      type: "adminQrEvidence",
      number,
      setupRevision: state.tables.find((table) => table.number === number)?.setupRevision ?? 0,
      downloaded: true,
    });
  }
  const current = code?.number === number ? code : null;
  return (
    <div className="grid min-w-0 justify-items-center gap-3">
      <div className="grid size-52 place-items-center overflow-hidden rounded-inset bg-white">
        {current ? (
          <Image
            src={current.image}
            alt={`Preview QR for Table ${number}`}
            width={208}
            height={208}
            unoptimized
          />
        ) : error ? (
          <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>
            Retry QR
          </Button>
        ) : (
          <Skeleton className="size-44" />
        )}
      </div>
      <p className="max-w-full text-center text-label font-semibold wrap-anywhere">
        {name || `Table ${number}`}
      </p>
      <p className="text-caption text-muted-foreground">Design preview · Permanent ID: {number}</p>
      <p className="max-w-full text-center text-caption break-all text-muted-foreground">
        {current?.url ?? tableQrPath(number)}
      </p>
      {downloadable && (
        <Button
          variant="outline"
          disabled={!current}
          onClick={() => {
            if (!current) return;
            const link = document.createElement("a");
            link.href = current.image;
            link.download = `spice-garden-table-${number}-preview.png`;
            link.click();
            downloaded();
          }}
        >
          Download PNG
        </Button>
      )}
      {tools && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            variant="outline"
            disabled={!current}
            onClick={async () => {
              if (!current) return;
              try {
                const svg = await QRCode.toString(current.url, {
                  type: "svg",
                  margin: 4,
                  errorCorrectionLevel: "M",
                });
                const blob = new Blob([svg], { type: "image/svg+xml" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `spice-garden-table-${number}-preview.svg`;
                link.click();
                downloaded();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                setFeedback("SVG downloaded. This is a preview code.");
              } catch {
                setFeedback("SVG could not be generated. Try again.");
              }
            }}
          >
            Download SVG
          </Button>
          <Button
            variant="outline"
            disabled={!current}
            onClick={async () => {
              if (!current) return;
              try {
                await navigator.clipboard.writeText(current.url);
                setFeedback("Preview URL copied.");
              } catch {
                setFeedback("Copy unavailable. Select and copy the URL shown above.");
              }
            }}
          >
            Copy QR URL
          </Button>
        </div>
      )}
      <AdminActivityBadge ids={[`qr:${number}`]} interactive />
      {feedback && (
        <p role="status" className="text-center text-caption text-muted-foreground">
          {feedback}
        </p>
      )}
    </div>
  );
}
