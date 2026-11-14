"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";

import { cn } from "@workspace/ui/lib/m3e/cn";

/** Fixed customer actions with a measured spacer so page content stays reachable. */
function BottomActionBar({ children, className, ...props }: ComponentProps<"div">) {
  const barRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const updateHeight = () => setHeight(bar.getBoundingClientRect().height);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="h-[calc(5.5rem+env(safe-area-inset-bottom))]"
        style={height === undefined ? undefined : { height }}
      />
      <div
        {...props}
        ref={barRef}
        data-slot="bottom-action-bar"
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 mx-auto max-w-205 border-t border-border bg-background px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6",
          className,
        )}
      >
        {children}
      </div>
    </>
  );
}

export { BottomActionBar };
