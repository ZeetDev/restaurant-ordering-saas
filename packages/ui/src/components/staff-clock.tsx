"use client";

import { useEffect, useState } from "react";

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
  return now ? (
    <time
      dateTime={now.toISOString()}
      aria-label={`Local time: ${time}`}
      className="whitespace-nowrap tabular-nums"
    >
      {time}
    </time>
  ) : (
    <span aria-label="Loading local time" className="inline-block w-18 tabular-nums">
      —:—
    </span>
  );
}
