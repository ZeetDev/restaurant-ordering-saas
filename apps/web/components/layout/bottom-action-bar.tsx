"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";

export function BottomActionBar({
  children,
  ...props
}: Omit<ComponentProps<"div">, "className" | "style">) {
  const barRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = barRef.current;
    if (!element) return;
    const measure = () => setHeight(element.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div aria-hidden="true" style={{ height }} />
      <div
        {...props}
        ref={barRef}
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-205 border-t border-outline-variant bg-surface-container pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 min-[375px]:px-5 sm:px-6">
          {children}
        </div>
      </div>
    </>
  );
}
