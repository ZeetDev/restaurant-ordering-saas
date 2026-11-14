"use client";

/* Custom route-navigation selectors are provided by bottom-navigation.css. */
/* eslint-disable better-tailwindcss/no-unknown-classes */

import { type ComponentProps, type ReactNode, useEffect, useRef } from "react";

export type BottomNavigationItem = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  badge?: number;
};

type BottomNavigationProps = {
  items: BottomNavigationItem[];
  activeItem: string;
  action?: ReactNode;
  renderLink: (props: ComponentProps<"a"> & { href: string }) => ReactNode;
};

/** Route navigation with the shared tabs indicator, preserving native link semantics. */
export function BottomNavigation({ items, activeItem, action, renderLink }: BottomNavigationProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  function moveTo(link: HTMLElement, animate: boolean) {
    const pill = pillRef.current;
    if (!pill) return;
    const previous = pill.style.transition;
    if (!animate) pill.style.transition = "none";
    pill.style.setProperty("--active-tab-left", `${link.offsetLeft}px`);
    pill.style.setProperty("--active-tab-top", `${link.offsetTop}px`);
    pill.style.setProperty("--active-tab-width", `${link.offsetWidth}px`);
    pill.style.setProperty("--active-tab-height", `${link.offsetHeight}px`);
    if (!animate) {
      void pill.offsetWidth;
      pill.style.transition = previous;
    }
  }

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const position = () => {
      const selected = bar.querySelector<HTMLElement>('[aria-current="page"]');
      if (selected) moveTo(selected, false);
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(bar);
    for (const link of bar.querySelectorAll("a")) observer.observe(link);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const selected = barRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (selected) moveTo(selected, true);
  }, [activeItem]);

  return (
    <div data-slot="bottom-navigation" className="space-y-3">
      {action}
      <div
        ref={barRef}
        className="customer-bottom-navigation"
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          const link = (event.target as HTMLElement).closest("a");
          if (link) moveTo(link, true);
        }}
      >
        <span ref={pillRef} aria-hidden="true" className="customer-bottom-navigation-indicator" />
        {items.map((item) => (
          <div key={item.id} className="contents">
            {renderLink({
              href: item.href,
              "aria-current": activeItem === item.id ? "page" : undefined,
              "aria-label": item.badge ? `${item.label}, ${item.badge} items` : item.label,
              className: "customer-bottom-navigation-link",
              children: (
                <>
                  <span className="relative inline-flex" aria-hidden="true">
                    {item.icon}
                    {item.badge && item.badge > 0 ? (
                      <span className="customer-bottom-navigation-badge">{item.badge}</span>
                    ) : null}
                  </span>
                  <span>{item.label}</span>
                </>
              ),
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
