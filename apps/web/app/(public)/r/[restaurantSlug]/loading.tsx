import { CustomerAppShell } from "@/components/layout/app-shell";
import { CheckoutLoading } from "@/components/customer/customer-checkout-parts";

export default function CustomerOrderingLoading() {
  return (
    <div className="min-h-dvh bg-surface-container">
      <CustomerAppShell>
        <CheckoutLoading label="Loading your table" />
      </CustomerAppShell>
    </div>
  );
}
