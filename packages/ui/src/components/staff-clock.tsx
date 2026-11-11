"use client";

import { useEffect, useState } from "react";

import { SlidingNumber } from "@workspace/ui/components/sliding-number";

/** Client-local clock; keep the initial markup independent of the server timezone. */
export function StaffClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const initial = window.setTimeout(() => setNow(new Date()), 0);
    const interval = window.setInterval(() => setNow(new Date()), 15_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);

  const time = now?.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const parts = now
    ? new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).formatToParts(now)
    : [];
  return now ? (
    <time
      dateTime={now.toISOString()}
      aria-label={`Local time: ${time}`}
      className="whitespace-nowrap tabular-nums"
    >
      <span aria-hidden="true" className="inline-flex items-center">
        {parts.map((part, index) => (
          <span key={`${part.type}:${index}`} className="whitespace-pre">
            {part.type === "hour" || part.type === "minute" ? (
              <SlidingNumber value={Number(part.value)} padStart={part.value.length === 2} />
            ) : (
              part.value
            )}
          </span>
        ))}
      </span>
      <span className="sr-only">{time}</span>
    </time>
  ) : (
    <span aria-label="Loading local time" className="inline-block w-18 tabular-nums">
      —:—
    </span>
  );
}
