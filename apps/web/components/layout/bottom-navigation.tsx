"use client";

import { type ComponentProps, type ReactNode } from "react";

import { NavigationBar, NavigationBarItem } from "@workspace/ui/components/m3e/navigation";

export function BottomNavigation({
  items,
  activeItem,
  action,
  renderLink,
}: {
  items: { id: string; label: string; href: string; icon: ReactNode; badge?: number }[];
  activeItem: string;
  action?: ReactNode;
  renderLink: (props: ComponentProps<"a"> & { href: string }) => ReactNode;
}) {
  return (
    <>
      {action}
      <NavigationBar aria-label="Customer navigation">
        {items.map((item) => (
          <NavigationBarItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            active={activeItem === item.id}
            badge={item.badge}
            render={renderLink({ href: item.href }) as React.ReactElement}
          ></NavigationBarItem>
        ))}
      </NavigationBar>
    </>
  );
}
