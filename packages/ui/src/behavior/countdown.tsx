"use client";

import { useEffect, useState } from "react";

/** Display-only countdown; the server/provider remains responsible for rate limits. */
export function useCountdown(deadline: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!deadline) return;
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [deadline]);
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
