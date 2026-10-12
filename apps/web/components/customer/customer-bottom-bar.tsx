"use client";

import Link from "next/link";

import { BottomNavigation } from "@workspace/ui/components/bottom-navigation";
import { Bell, ClipboardList, House, Utensils } from "lucide-react";

type CustomerBottomBarProps = {
  restaurantSlug: string;
  activeItem?: "home" | "menu" | "orders" | "service";
};

export function CustomerBottomBar({ restaurantSlug, activeItem = "menu" }: CustomerBottomBarProps) {
  const base = `/r/${restaurantSlug}`;
  return (
    <BottomNavigation
      activeItem={activeItem}
      items={[
        {
          id: "home",
          label: "Home",
          href: `${base}/home`,
          icon: <House className="size-5" />,
        },
        {
          id: "menu",
          label: "Menu",
          href: activeItem === "menu" ? "#menu" : base,
          icon: <Utensils className="size-5" />,
        },
        {
          id: "orders",
          label: "Orders",
          href: `${base}/orders`,
          icon: <ClipboardList className="size-5" />,
        },
        {
          id: "service",
          label: "Service",
          href: `${base}/request-service`,
          icon: <Bell className="size-5" />,
        },
      ]}
      renderLink={(props) => <Link {...props} />}
    />
  );
}
