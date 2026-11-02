"use client";

import { type RefObject, useEffect, useState } from "react";

/** Keep the shorter desktop column in view without creating a nested scroller. */
export function useStickyColumns(
  leftRef: RefObject<HTMLElement | null>,
  rightRef: RefObject<HTMLElement | null>,
) {
  const [column, setColumn] = useState<"left" | "right" | null>(null);

  useEffect(() => {
    const left = leftRef.current;
    const right = rightRef.current;
    if (!left || !right) return;
    let frame = 0;
    const update = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (!window.matchMedia("(min-width: 1280px)").matches) {
          setColumn(null);
          return;
        }
        const difference = left.offsetHeight - right.offsetHeight;
        setColumn(Math.abs(difference) < 24 ? null : difference < 0 ? "left" : "right");
      });
    };
    const observer = new ResizeObserver(update);
    observer.observe(left);
    observer.observe(right);
    window.addEventListener("resize", update);
    update();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [leftRef, rightRef]);

  return column;
}
