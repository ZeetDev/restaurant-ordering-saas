import type { Metadata } from "next";

import { OwnerWorkspace } from "@/components/owner/owner-workspace";
export const metadata: Metadata = {
  title: { absolute: "Your restaurant workspace · Table Service" },
};
export default function WorkspacePage() {
  return <OwnerWorkspace />;
}
