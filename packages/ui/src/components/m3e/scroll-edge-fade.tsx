"use client";

import * as React from "react";

import { cn } from "../../lib/m3e/cn";

type ScrollEdgeSide = "left" | "right" | "both";

const TOKEN_COLORS: Record<string, string> = {
  background: "var(--color-background)",
  surface: "var(--color-surface)",
  "surface-container": "var(--color-surface-container)",
  "surface-container-low": "var(--color-surface-container-low)",
  "surface-container-high": "var(--color-surface-container-high)",
  "surface-container-highest": "var(--color-surface-container-highest)",
  "surface-container-lowest": "var(--color-surface-container-lowest)",
};

function cssSize(value: number | string | undefined, fallback: string) {
  if (value == null) return fallback;
  return typeof value === "number" ? `${value}px` : value;
}

function resolveColor(color: string) {
  return TOKEN_COLORS[color] ?? color;
}

function isTransparentColor(value: string) {
  const v = value.trim().toLowerCase();
  return (
    !v ||
    v === "transparent" ||
    v === "rgba(0, 0, 0, 0)" ||
    v === "rgb(0, 0, 0, 0)" ||
    /^rgba?\([^)]*,\s*0\s*\)$/.test(v)
  );
}

/** Walk ancestors until an opaque background is found. */
function sampleBackgroundColor(from: Element | null): string | null {
  let node: Element | null = from;
  while (node && node instanceof HTMLElement) {
    const bg = getComputedStyle(node).backgroundColor;
    if (!isTransparentColor(bg)) return bg;
    node = node.parentElement;
  }
  return null;
}

/**
 * Sample the painted backdrop at the rail's screen edge (not a random
 * ancestor). Hides fade overlays briefly so elementFromPoint sees the page.
 */
function sampleEdgeBackdrop(root: HTMLElement): string | null {
  const rect = root.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) {
    return sampleBackgroundColor(root.parentElement);
  }

  const fades = root.querySelectorAll<HTMLElement>(
    "[data-slot='scroll-edge-fade-left'], [data-slot='scroll-edge-fade-right']",
  );
  const prev = [...fades].map((el) => el.style.visibility);
  for (const el of fades) el.style.visibility = "hidden";

  const y = Math.min(rect.top + Math.max(8, rect.height * 0.35), rect.bottom - 2);
  const points = [
    { x: Math.min(rect.right - 1, rect.left + rect.width - 1), y },
    { x: Math.max(rect.left + 1, 0), y },
  ];

  let found: string | null = null;
  for (const point of points) {
    const hit = document.elementFromPoint(point.x, point.y);
    found = sampleBackgroundColor(hit);
    if (found) break;
  }

  fades.forEach((el, i) => {
    el.style.visibility = prev[i] ?? "";
  });

  return found ?? sampleBackgroundColor(root.parentElement);
}

/**
 * Same-hue soft fade. Uses relative-color alpha so the stop never mixes
 * through transparent black (the muddy solid band).
 */
function edgeGradient(
  side: "left" | "right",
  color: string,
  easing: "linear" | "ease",
) {
  const axis = side === "left" ? "to right" : "to left";
  const clear = `rgb(from ${color} r g b / 0)`;
  if (easing === "linear") {
    return `linear-gradient(${axis}, ${color} 0%, ${clear} 100%)`;
  }
  const edge = `rgb(from ${color} r g b / 0.92)`;
  const mid = `rgb(from ${color} r g b / 0.45)`;
  const soft = `rgb(from ${color} r g b / 0.12)`;
  return `linear-gradient(${axis}, ${edge} 0%, ${mid} 40%, ${soft} 72%, ${clear} 100%)`;
}

export type ScrollEdgeFadeProps = {
  children: React.ReactNode;
  /** Which edges receive a fade. Default `both`. */
  side?: ScrollEdgeSide;
  /**
   * Fade thickness along the scroll axis.
   * Number = px. Default `48`.
   */
  width?: number | string;
  /**
   * Overlay height. Number = px. Default `100%`.
   */
  height?: number | string;
  /**
   * Edge fill color. Pass a theme token (`background`, `surface-container`, …)
   * or any CSS color. Omit / `"auto"` to sample the nearest opaque parent
   * background (default).
   */
  color?: string;
  /** Solid-edge opacity from 0 to 1. Default `1`. */
  opacity?: number;
  /** Softens the fade stop. Default `ease`. */
  easing?: "linear" | "ease";
  /** Overlay stacking. Default `2`. */
  zIndex?: number;
  /**
   * When true, left/right fades appear only while content overflows that edge.
   * Default `true`.
   */
  overflowOnly?: boolean;
  /** Force the left fade on or off (overrides overflow detection). */
  showLeft?: boolean;
  /** Force the right fade on or off (overrides overflow detection). */
  showRight?: boolean;
  className?: string;
  edgeClassName?: string;
};

/**
 * Soft left/right edge fades for horizontal rails and carousels so clipped
 * slides read as scrollable instead of hard-cut.
 *
 * Put full-gutter bleed on this wrapper (`-mx-4 px-4` matching the page) so
 * the veil sits on the screen edge, not the inner content box.
 */
function ScrollEdgeFade({
  children,
  side = "both",
  width = 48,
  height = "100%",
  color = "auto",
  opacity = 1,
  easing = "ease",
  zIndex = 2,
  overflowOnly = true,
  showLeft,
  showRight,
  className,
  edgeClassName,
}: ScrollEdgeFadeProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(!overflowOnly);
  const [canScrollRight, setCanScrollRight] = React.useState(!overflowOnly);
  const [autoColor, setAutoColor] = React.useState<string | null>(null);
  const controlled = showLeft != null || showRight != null;
  const useAuto = color === "auto" || color == null || color === "";

  React.useEffect(() => {
    if (!useAuto) {
      setAutoColor(null);
      return undefined;
    }

    const root = rootRef.current;
    if (!root) return undefined;

    const update = () => {
      setAutoColor(
        sampleEdgeBackdrop(root) ?? "var(--color-background)",
      );
    };

    update();
    const resize = new ResizeObserver(update);
    resize.observe(root);
    if (root.parentElement) resize.observe(root.parentElement);
    window.addEventListener("scroll", update, { passive: true, capture: true });

    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", update, true);
    };
  }, [useAuto]);

  React.useEffect(() => {
    if (!overflowOnly || controlled) {
      if (!overflowOnly && !controlled) {
        setCanScrollLeft(true);
        setCanScrollRight(true);
      }
      return undefined;
    }

    const root = rootRef.current;
    if (!root) return undefined;

    const viewport =
      root.querySelector<HTMLElement>("[data-slot=carousel-content]") ??
      ([...root.querySelectorAll<HTMLElement>("*")].find((node) => {
        const { overflowX } = getComputedStyle(node);
        return overflowX === "auto" || overflowX === "scroll" || overflowX === "hidden";
      }) ??
        null);

    if (!viewport) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return undefined;
    }

    const items = [
      ...viewport.querySelectorAll<HTMLElement>("[data-slot=carousel-item]"),
    ];
    const first = items[0] ?? (viewport.firstElementChild as HTMLElement | null);
    const last =
      items.at(-1) ??
      (viewport.lastElementChild as HTMLElement | null) ??
      first;

    const updateFromMetrics = () => {
      const track = viewport.firstElementChild as HTMLElement | null;
      if (track && items.length === 0) {
        const max = Math.max(0, track.scrollWidth - viewport.clientWidth);
        const left = viewport.scrollLeft;
        setCanScrollLeft(left > 1);
        setCanScrollRight(left < max - 1);
        return;
      }

      const bounds = viewport.getBoundingClientRect();
      if (!first || !last) {
        setCanScrollLeft(false);
        setCanScrollRight(false);
        return;
      }
      const firstBox = first.getBoundingClientRect();
      const lastBox = last.getBoundingClientRect();
      setCanScrollLeft(firstBox.left < bounds.left - 2);
      setCanScrollRight(lastBox.right > bounds.right + 2);
    };

    updateFromMetrics();

    const observers: IntersectionObserver[] = [];
    if (first && last) {
      const io = new IntersectionObserver(updateFromMetrics, {
        root: viewport,
        threshold: [0, 0.01, 0.99, 1],
      });
      io.observe(first);
      if (last !== first) io.observe(last);
      observers.push(io);
    }

    viewport.addEventListener("scroll", updateFromMetrics, { passive: true });
    const onInteract = () => {
      updateFromMetrics();
      window.requestAnimationFrame(updateFromMetrics);
    };
    viewport.addEventListener("pointerup", onInteract);
    viewport.addEventListener("touchend", onInteract);
    const resize = new ResizeObserver(updateFromMetrics);
    resize.observe(viewport);
    if (viewport.firstElementChild instanceof HTMLElement) {
      resize.observe(viewport.firstElementChild);
    }

    return () => {
      viewport.removeEventListener("scroll", updateFromMetrics);
      viewport.removeEventListener("pointerup", onInteract);
      viewport.removeEventListener("touchend", onInteract);
      resize.disconnect();
      for (const observer of observers) observer.disconnect();
    };
  }, [overflowOnly, controlled]);

  const leftVisible =
    (side === "left" || side === "both") && (showLeft ?? canScrollLeft);
  const rightVisible =
    (side === "right" || side === "both") && (showRight ?? canScrollRight);

  const fadeWidth = cssSize(width, "48px");
  const fadeHeight = cssSize(height, "100%");
  const fadeColor = useAuto
    ? (autoColor ?? "var(--color-background)")
    : resolveColor(color);

  const edgeStyle = (sideEdge: "left" | "right"): React.CSSProperties => ({
    width: fadeWidth,
    height: fadeHeight,
    zIndex,
    opacity,
    backgroundImage: edgeGradient(sideEdge, fadeColor, easing),
    transition: "opacity 180ms ease",
  });

  return (
    <div
      ref={rootRef}
      data-slot="scroll-edge-fade"
      className={cn("relative", className)}
    >
      {children}
      {leftVisible ? (
        <div
          aria-hidden="true"
          data-slot="scroll-edge-fade-left"
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0",
            height === "100%" && "h-full",
            edgeClassName,
          )}
          style={edgeStyle("left")}
        />
      ) : null}
      {rightVisible ? (
        <div
          aria-hidden="true"
          data-slot="scroll-edge-fade-right"
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0",
            height === "100%" && "h-full",
            edgeClassName,
          )}
          style={edgeStyle("right")}
        />
      ) : null}
    </div>
  );
}

export { ScrollEdgeFade };
export type { ScrollEdgeSide };
