import { CashierShell } from "@/components/cashier/cashier-shell";

export default function CashierLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <CashierShell>{children}</CashierShell>;
}
