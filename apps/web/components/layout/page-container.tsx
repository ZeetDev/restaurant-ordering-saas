import type { ComponentPropsWithoutRef } from "react";

import styles from "./page-container.module.css";

export const pageContainerSizes = ["sm", "md", "default", "lg"] as const;
export type PageContainerSize = (typeof pageContainerSizes)[number];

type PageContainerProps = ComponentPropsWithoutRef<"div"> & {
  as?: "div" | "main" | "section" | "header" | "footer";
  size?: PageContainerSize;
};

/** Shared content width and responsive gutters for non-admin pages. */
export function PageContainer({
  as: Component = "div",
  size = "default",
  className,
  ...props
}: PageContainerProps) {
  return (
    <Component
      {...props}
      data-slot="page-container"
      data-size={size}
      className={[styles.container, className].filter(Boolean).join(" ")}
    />
  );
}
