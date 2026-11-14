import { type ReactNode } from "react";

import { Separator } from "@workspace/ui/components/m3e/separator";

export function AppFooter({
  children,
  icon,
  secondary,
}: {
  children?: ReactNode;
  icon?: ReactNode;
  secondary?: ReactNode;
}) {
  return (
    <footer>
      <Separator></Separator>
      {icon}
      <p className="text-body-small">{children}</p>
      {secondary ? <p className="text-body-small">{secondary}</p> : null}
    </footer>
  );
}
