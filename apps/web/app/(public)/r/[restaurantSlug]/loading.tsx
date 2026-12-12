import { CheckoutLoading } from "@/components/customer/customer-checkout-parts";
import { CustomerAppShell } from "@/components/layout/app-shell";

export default function CustomerOrderingLoading() {
  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell>
        <CheckoutLoading label="Loading your table" />
      </CustomerAppShell>
    </div>
  );
}
