"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";

import { DockedToolbar } from "@workspace/ui/components/m3e/toolbar";

export function BottomActionBar({
  children,
  ...props
}: Omit<ComponentProps<typeof DockedToolbar>, "className" | "style">) {
  const barRef = useRef<HTMLDivElement>(null),
    [height, setHeight] = useState(0);
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const measure = () => setHeight(el.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <div aria-hidden="true" style={{ height }} />
      <div
        ref={barRef}
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-205 pb-[env(safe-area-inset-bottom)]"
      >
        <DockedToolbar {...props}>{children}</DockedToolbar>
      </div>
    </>
  );
}
