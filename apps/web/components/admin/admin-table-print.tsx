"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import { useActivityOpened } from "@workspace/ui/behavior/activity";
import { Button } from "@workspace/ui/components/m3e/button";
import QRCode from "qrcode";

import { tableName } from "@/lib/admin-access";
import { tableQrPath } from "@/lib/admin-setup";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { useRestaurantPreview, useRestaurantPreviewReady } from "@/lib/use-restaurant-preview";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import styles from "./admin-print.module.css";

export function AdminTablePrint({ selectedNumbers }: { selectedNumbers?: number[] }) {
  const state = useRestaurantPreview();
  const ready = useRestaurantPreviewReady();
  const numbers = state.tables
    .filter((table) => selectedNumbers === undefined || selectedNumbers.includes(table.number))
    .map((table) => table.number)
    .sort((a, b) => a - b);
  const key = JSON.stringify(numbers);
  const missing =
    selectedNumbers !== undefined && selectedNumbers.some((number) => !numbers.includes(number));
  const [result, setResult] = useState<{
    key: string;
    rows: { number: number; image: string; url: string }[];
  } | null>(null);
  const [error, setError] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const list = JSON.parse(key) as number[];
    Promise.all(
      list.map(async (number) => {
        const url = new URL(tableQrPath(number), window.location.origin).href;
        return { number, url, image: await QRCode.toDataURL(url, { margin: 4, width: 320 }) };
      }),
    ).then(
      (rows) => {
        if (active) {
          setResult({ key, rows });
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
  }, [key, ready, attempt]);
  const rows = result?.key === key ? result.rows : null;
  useActivityOpened(
    ready && !missing ? numbers.map((number) => `qr:${number}`) : [],
    `qr-print:${key}:${ready}`,
  );
  return (
    <div className={styles.sheet}>
      <div className={styles.controls}>
        <h2 className="text-title-large font-bold">Table QR print preview</h2>
        <p className="mt-2 text-body-medium text-muted-foreground">
          Preview only. Verify the public restaurant domain before printing for service.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button nativeButton={false} render={<Link href="/admin/tables" />} variant={"outline"}>
            Back to tables
          </Button>
          <Button disabled={!ready || missing || !rows?.length} onClick={() => window.print()}>
            Print preview sheet
          </Button>
          <Button
            disabled={!ready || missing || !rows?.length}
            onClick={() => {
              try {
                for (const number of numbers)
                  restaurantPreview.dispatch({
                    type: "adminQrEvidence",
                    number,
                    setupRevision:
                      state.tables.find((table) => table.number === number)?.setupRevision ?? 0,
                    printed: true,
                  });
                setFeedback("Printed preview check recorded for the selected tables.");
              } catch (cause) {
                setFeedback(cause instanceof Error ? cause.message : "Could not record the check.");
              }
            }}
            variant={"outline"}
          >
            I checked the printed previews
          </Button>
          {error && (
            <Button onClick={() => setAttempt((value) => value + 1)} variant={"outline"}>
              Retry QR generation
            </Button>
          )}
        </div>
        {feedback && (
          <p role="status" className="mt-4 text-body-medium">
            {feedback}
          </p>
        )}
        {!rows && (
          <p className="mt-4" role="status">
            {error ? "Unable to generate the QR sheet." : "Preparing QR codes…"}
          </p>
        )}
        {ready && (missing || !numbers.length) && (
          <p role="alert" className="mt-4">
            One or more selected tables were not found. Return to Tables and review your print
            selection.
          </p>
        )}
      </div>
      <div className={styles.codes}>
        {ready &&
          !missing &&
          rows?.map((row) => (
            <section key={row.number} className={styles.code}>
              <h3>
                Spice Garden ·{" "}
                {tableName(state.tables.find((table) => table.number === row.number)!)}
              </h3>
              <p>
                Permanent table ID: {row.number}
                {state.tables.find((table) => table.number === row.number)?.enabled === false
                  ? " · Disabled"
                  : ""}
              </p>
              <Image
                src={row.image}
                alt={`QR for Table ${row.number}`}
                width={220}
                height={220}
                unoptimized
              />
              <p>{row.url}</p>
              <p>Design preview · Not for service</p>
            </section>
          ))}
      </div>
    </div>
  );
}
