"use client";

import { type ReactNode, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";

import { type DesignSystemPageId, designSystemPages } from "@/data/static/design-system-catalog";

export function DesignSystemNav({
  current,
  children,
}: {
  current: DesignSystemPageId;
  children?: ReactNode;
}) {
  const router = useRouter();
  const tabScrollArea = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = tabScrollArea.current;
    const tab = area?.querySelector('[role="tab"][aria-selected="true"]');
    if (!area || !tab) return;

    const viewport = area.getBoundingClientRect();
    const selected = tab.getBoundingClientRect();
    if (selected.left < viewport.left) area.scrollLeft += selected.left - viewport.left;
    else if (selected.right > viewport.right) area.scrollLeft += selected.right - viewport.right;
  }, [current]);

  return (
    <Tabs
      className="min-w-0"
      value={current}
      onValueChange={(value) => {
        const page = designSystemPages.find((entry) => entry.id === value);
        if (!page || page.id === current) return;
        hapticFeedback("selection");
        router.push(page.href);
      }}
    >
      <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center">
        <div ref={tabScrollArea} className="min-w-0 flex-1 scrollbar-thin overflow-x-auto">
          <div className="min-w-max">
            <TabsList aria-label="Design system" variant="secondary" activateOnFocus={false}>
              {designSystemPages.map(({ id, label, icon }) => (
                <TabsTrigger key={id} value={id}>
                  <Icon name={icon} />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </div>
        <div className="shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="text" />}
              onClick={() => hapticFeedback("selection")}
            >
              <Icon name="open_in_new" />
              Screen previews
              <Icon name="arrow_drop_down" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                render={<Link href="/design-system/checkout" />}
                nativeButton={false}
              >
                <Icon name="restaurant" />
                Checkout and visit states
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/design-system/auth" />} nativeButton={false}>
                <Icon name="login" />
                Authentication
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <TabsContent value={current} className="min-w-0">
        {children}
      </TabsContent>
    </Tabs>
  );
}
