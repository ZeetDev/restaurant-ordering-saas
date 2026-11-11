import { KitchenShell } from "@/components/kitchen/kitchen-shell";

export default function KitchenLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <KitchenShell>{children}</KitchenShell>;
}
