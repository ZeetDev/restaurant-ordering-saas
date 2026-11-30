"use client";

import { Icon as Iconify, type IconProps as IconifyIconProps } from "@iconify/react/offline";

import { cn } from "../../lib/m3e/cn";

import { registerIcons, warnIfMissing } from "./icon-registry";

/**
 * Material Symbols Rounded (`material-symbols:*`), from the bundled icon data.
 * Names use Material's ligature spelling ("arrow_back") or Iconify's
 * ("arrow-back"). Unfilled icons are `*-outline-rounded`, filled `*-rounded`.
 */
export function symbolName(name: string, filled: boolean) {
  const base = name.replaceAll("_", "-");
  const icon = base.startsWith("material-symbols:")
    ? base
    : `material-symbols:${base}${filled ? "" : "-outline"}-rounded`;
  warnIfMissing(icon);
  return icon;
}

type IconProps = Omit<IconifyIconProps, "icon" | "children" | "fill"> & {
  /** Material Symbols name, or a full Iconify name for an exact glyph. */
  name: string;
  /**
   * true: filled glyph. "auto": outlined, filled while the surrounding control
   * is selected (aria-pressed / data-pressed / aria-selected / data-active /
   * aria-current / aria-checked) — M3 fills icons of selected items by default.
   */
  fill?: boolean | "auto";
  /** px, defaults to 24 */
  size?: number;
};

function Icon({ name, fill = "auto", size, className, style, ...props }: IconProps) {
  const common = {
    "aria-hidden": true,
    "data-slot": "icon",
    width: size ?? 24,
    height: size ?? 24,
    ...props,
  };
  if (fill === "auto" && !name.startsWith("material-symbols:")) {
    return (
      <span
        aria-hidden={common["aria-hidden"]}
        data-slot="icon"
        className={cn(
          "m3-icon-auto inline-flex size-6 shrink-0 items-center justify-center align-middle",
          className,
        )}
        style={{ ...(size == null ? {} : { width: size, height: size }), ...style }}
      >
        <Iconify
          icon={symbolName(name, false)}
          {...common}
          width="100%"
          height="100%"
          className="m3-icon-outline size-full"
        />
        <Iconify
          icon={symbolName(name, true)}
          {...common}
          width="100%"
          height="100%"
          className="m3-icon-filled size-full"
        />
      </span>
    );
  }
  return (
    <Iconify
      icon={symbolName(name, fill === true)}
      {...common}
      style={style}
      className={cn("inline-block shrink-0 align-middle", className)}
    />
  );
}

export { Icon, registerIcons };
