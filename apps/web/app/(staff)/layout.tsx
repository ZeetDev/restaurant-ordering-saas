import { cookies } from "next/headers";

import { SidebarProvider } from "@workspace/ui/components/m3e/sidebar";
import type { CSSProperties } from "react";

export default async function StaffLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const expanded = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <SidebarProvider defaultOpen={expanded} style={{ "--sidebar-width": "19rem" } as CSSProperties}>
      {children}
    </SidebarProvider>
  );
}
