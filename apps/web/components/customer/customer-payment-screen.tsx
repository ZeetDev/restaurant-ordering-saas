"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  IconArrowRight,
  IconCheck,
  IconChevronRight,
  IconClockHour3,
  IconCreditCard,
  IconLock,
  IconReceipt,
  IconRefresh,
  IconShieldCheck,
  IconWifiOff,
} from "@tabler/icons-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import { BottomActionBar } from "@workspace/ui/components/bottom-action-bar";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/m3e/input";
import { Notice } from "@workspace/ui/components/notice";
import { StatusBadge } from "@workspace/ui/components/status-badge";
import { Surface } from "@workspace/ui/components/surface";
import { Description, Text } from "@workspace/ui/components/typography";

import {
  isConnectedCustomerPreview,
  useCustomerCart,
  useCustomerCheckout,
} from "@/lib/customer-cart";
import { cartFingerprint, validateCheckout } from "@/lib/customer-checkout";
import { checkoutPreview, customerCheckoutAdapter } from "@/lib/customer-checkout-adapter";

import { FullPreviewReference, PreviewReference } from "@/components/preview-reference";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";
import { customerPaymentMethods, customerUpiApps } from "@/data/static/customer-payment";

import styles from "./customer-checkout.module.css";
import {
  CheckoutChoice,
  CheckoutContext,
  CheckoutFrame,
  CheckoutLoading,
  CheckoutMoney,
  CheckoutPreviewNotice,
  CheckoutSummary,
  MissingCheckout,
} from "./customer-checkout-parts";

const steps = [
  "options",
  "summary",
  "upi",
  "more",
  "upi-id",
  "processing",
  "pending",
  "paid",
  "counter",
  "token",
  "waiting",
  "failed",
  "canceled",
] as const;
type PaymentStep = (typeof steps)[number];

export function CustomerPaymentScreen({
  restaurantSlug,
  requestedStep,
}: {
  restaurantSlug: string;
  requestedStep?: string;
}) {
  const router = useRouter();
  const { ready, checkout, counterCancellation, updateCheckout, completeCheckout } =
    useCustomerCheckout(restaurantSlug);
  const { cart, itemInstructions, checkoutDetails } = useCustomerCart(restaurantSlug);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const [upiId, setUpiId] = useState("");
  const [upiError, setUpiError] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const operationLock = useRef(false);
  const pollLock = useRef(false);
  const base = `/r/${restaurantSlug}`;
  const paymentHref = `${base}/payment`;
  const restrictedMethods = customerDesignPreview && requestedStep === "restricted";
  let step: PaymentStep = steps.includes(requestedStep as PaymentStep)
    ? (requestedStep as PaymentStep)
    : "options";
  // URL changes never establish payment success. The saved provider state wins.
  if (checkout?.paymentStatus === "paid") step = "paid";
  else if (checkout?.counterToken && checkout.paymentStatus === "pending")
    step = step === "waiting" ? "waiting" : "token";
  else if (checkout?.paymentStatus === "pending")
    step = step === "processing" ? "processing" : "pending";
  else if (
    step === "paid" ||
    step === "token" ||
    step === "waiting" ||
    step === "processing" ||
    step === "pending"
  )
    step = "options";
  else if ((step === "failed" || step === "canceled") && checkout?.paymentStatus !== step)
    step = "options";
  if (checkout?.paymentStatus === "failed") step = "failed";
  if (checkout?.paymentStatus === "canceled") step = "canceled";
  if (["summary", "upi", "more", "upi-id"].includes(step) && checkout?.method !== "upi")
    step = "options";
  if (step === "counter" && checkout?.method !== "counter") step = "options";

  const method =
    customerPaymentMethods.find((option) => option.id === checkout?.method) ??
    customerPaymentMethods[0];
  const visibleApps = customerUpiApps.filter((_, index) =>
    step === "more" ? index >= 2 : index < 2,
  );
  const app = visibleApps.find((option) => option.id === checkout?.upiApp) ?? visibleApps[0]!;
  const locked = checkout?.paymentStatus === "pending" || checkout?.paymentStatus === "paid";
  const titles: Record<PaymentStep, string> = {
    options: "Payment",
    summary: "Review payment",
    upi: "Pay with UPI",
    more: "More UPI options",
    "upi-id": "UPI ID",
    processing: "Payment status",
    pending: "Payment status",
    paid: "Payment confirmed",
    counter: "Pay at counter",
    token: "Counter token",
    waiting: "Waiting for cashier",
    failed: "Payment failed",
    canceled: "Payment canceled",
  };
  const backHref = locked
    ? `${base}/orders`
    : step === "options"
      ? `${base}/cart`
      : step === "summary" || step === "counter"
        ? paymentHref
        : step === "more" || step === "upi-id"
          ? `${paymentHref}?step=upi`
          : `${paymentHref}?step=summary`;

  function go(next: PaymentStep) {
    setError("");
    router.push(next === "options" ? paymentHref : `${paymentHref}?step=${next}`);
  }

  useEffect(() => {
    const update = () => setIsOnline(customerDesignPreview || navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (checkout?.orderId) router.replace(`${base}/orders/${checkout.orderId}?confirmed=1`);
  }, [base, checkout?.orderId, router]);

  useEffect(() => {
    // DESIGN PHASE: keep processing/pending screens visible until the next click.
    if (customerDesignPreview) return;
    if (!checkout || checkout.paymentStatus !== "pending" || checkout.method !== "upi" || !isOnline)
      return;
    let disposed = false;
    const check = async () => {
      if (pollLock.current) return;
      pollLock.current = true;
      try {
        const result = await customerCheckoutAdapter.checkPayment(checkout);
        if (!disposed && result.paymentStatus === "paid") {
          updateCheckout(result);
          setError("");
          setAnnouncement("Payment confirmed. Your order has not been sent yet.");
          router.replace(`${paymentHref}?step=paid`);
        }
      } catch (cause) {
        if (!disposed)
          setError(
            cause instanceof Error ? cause.message : "We couldn’t check payment. Please try again.",
          );
      } finally {
        pollLock.current = false;
      }
    };
    void check();
    const interval = window.setInterval(() => void check(), 3000);
    return () => {
      disposed = true;
      window.clearInterval(interval);
    };
  }, [checkout, isOnline, paymentHref, router, updateCheckout]);

  async function run(action: "send" | "pay" | "token" | "check") {
    if (!checkout || operationLock.current || !isOnline) return;
    operationLock.current = true;
    setBusy(true);
    setError("");
    try {
      if (
        action !== "check" &&
        !locked &&
        checkout.billingSettings &&
        !checkout.billingSettings.guestMethods[checkout.method]
      )
        throw new Error("Choose an available payment method before continuing.");
      // Restore server price/availability and fingerprint checks for real ordering.
      if (!customerDesignPreview && action !== "check") {
        validateCheckout(checkout, customerMenu);
        if (
          !locked &&
          checkout.fingerprint !== cartFingerprint(cart, itemInstructions, checkoutDetails)
        ) {
          throw new Error(
            "Your cart has changed. Review it again before continuing. No order was sent.",
          );
        }
      }
      if (action === "send") {
        if (checkout.orderId) {
          router.replace(`${base}/orders/${checkout.orderId}`);
          return;
        }
        const order = await customerCheckoutAdapter.submitOrder(checkout);
        completeCheckout(order);
        router.replace(`${base}/orders/${order.orderId}?confirmed=1`);
      } else if (action === "pay") {
        if (
          !customerDesignPreview &&
          step === "upi-id" &&
          !/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/.test(upiId.trim())
        ) {
          setUpiError("Enter a valid UPI ID, for example name@bank.");
          document.getElementById("checkout-upi-id")?.focus();
          return;
        }
        const result = await customerCheckoutAdapter.startPayment(checkout, {
          app: step === "upi-id" ? "upi-id" : app.id,
          upiId: step === "upi-id" ? upiId.trim() : undefined,
        });
        updateCheckout({ ...result, upiApp: step === "upi-id" ? "upi-id" : app.id });
        go("processing");
      } else if (action === "token") {
        updateCheckout(await customerCheckoutAdapter.createCounterToken(checkout));
        go("token");
      } else {
        const result =
          checkout.method === "counter"
            ? await customerCheckoutAdapter.checkCounter(checkout)
            : await customerCheckoutAdapter.checkPayment(checkout);
        updateCheckout(result);
        setAnnouncement(
          result.paymentStatus === "paid"
            ? "Payment confirmed."
            : result.paymentStatus === "canceled"
              ? "The cashier canceled this unpaid token. Your items are saved."
              : "Payment is still awaiting confirmation. Please don’t pay again.",
        );
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "We couldn’t complete that. Your order details are saved.",
      );
    } finally {
      operationLock.current = false;
      setBusy(false);
    }
  }

  if (!ready)
    return (
      <CheckoutFrame restaurantSlug={restaurantSlug} title="Payment">
        <CheckoutLoading />
      </CheckoutFrame>
    );
  if (!checkout)
    return (
      <CheckoutFrame restaurantSlug={restaurantSlug} title="Payment">
        <MissingCheckout restaurantSlug={restaurantSlug} />
      </CheckoutFrame>
    );

  let actionLabel = "Continue";
  let action: () => void = () => go("options");
  let showAmount = true;
  if (step === "options") {
    actionLabel = method.action;
    action = () =>
      checkout.method === "later"
        ? void run("send")
        : go(checkout.method === "counter" ? "counter" : "summary");
  } else if (step === "summary") {
    actionLabel = "Choose UPI method";
    action = () => go("upi");
  } else if (step === "upi" || step === "more" || step === "upi-id") {
    actionLabel = step === "upi-id" ? "Request payment" : `Pay with ${app.label}`;
    action = () => void run("pay");
  } else if (step === "counter") {
    actionLabel = "Create counter token";
    action = () => void run("token");
  } else if (step === "token") {
    actionLabel = "I’m at the counter";
    action = () => go("waiting");
    showAmount = false;
  } else if (step === "processing" || step === "pending" || step === "waiting") {
    actionLabel = "Check payment status";
    action = () => void run("check");
    showAmount = false;
  } else if (step === "paid") {
    actionLabel = "Send paid order";
    action = () => void run("send");
    showAmount = false;
  } else if (step === "failed" || step === "canceled") {
    actionLabel = "Choose payment method";
    action = () => {
      updateCheckout({
        id: crypto.randomUUID(),
        counterToken: undefined,
        paymentStatus: "idle",
        paymentReference: undefined,
        paymentStartedAt: undefined,
      });
      go("options");
    };
    showAmount = false;
  }

  return (
    <CheckoutFrame restaurantSlug={restaurantSlug} title={titles[step]} backHref={backHref}>
      <section className="px-5 pt-4 pb-6 sm:px-6" aria-labelledby="payment-heading">
        <CheckoutContext checkout={checkout} />
        {step === "options" ? (
          <>
            <Text as="h1" id="payment-heading" variant="title" balance>
              How would you like to pay?
            </Text>
            <Description className="mt-2">
              One last step before your order goes to the team.
            </Description>
            <div className="mt-6 flex items-center justify-between gap-4 border-y border-border py-4">
              <Text variant="body" tone="muted">
                This order · {checkout.itemCount} {checkout.itemCount === 1 ? "item" : "items"}
              </Text>
              <Text variant="heading" numeric>
                <CheckoutMoney value={checkout.total} />
              </Text>
            </div>
            <fieldset className="mt-6 space-y-3" disabled={busy}>
              <legend className="sr-only">Payment method</legend>
              {customerPaymentMethods
                .filter(
                  (option) =>
                    !checkout.billingSettings || checkout.billingSettings.guestMethods[option.id],
                )
                .map((option) => (
                  <CheckoutChoice
                    key={option.id}
                    name="payment-method"
                    value={option.id}
                    checked={checkout.method === option.id}
                    disabled={restrictedMethods && option.id !== "later"}
                    onChange={() => updateCheckout({ method: option.id })}
                    title={option.label}
                    description={
                      restrictedMethods && option.id !== "later"
                        ? "Not available at this restaurant"
                        : option.description
                    }
                    badge={
                      option.id === "later" ? (
                        <span className="rounded-control bg-card px-2 py-1 text-caption font-semibold text-primary">
                          Recommended
                        </span>
                      ) : undefined
                    }
                  />
                ))}
            </fieldset>
            <Notice
              className="mt-6"
              title={
                checkout.method === "later"
                  ? "Enjoy now, settle later"
                  : checkout.method === "upi"
                    ? "Pay first, then send"
                    : "Payment confirmed by the cashier"
              }
              icon={<IconShieldCheck className="size-5" />}
            >
              {method.note}
            </Notice>
            <Accordion
              className={styles.orderDetailsAccordion}
              size="sm"
              aria-label="Order details"
            >
              <AccordionItem value="order-details">
                <AccordionTrigger headingLevel={2}>Review order details</AccordionTrigger>
                <AccordionContent>
                  <CheckoutSummary checkout={checkout} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </>
        ) : step === "summary" || step === "counter" ? (
          <>
            <Text as="h1" id="payment-heading" variant="title">
              {step === "counter" ? "A token for the counter" : "Review before you pay"}
            </Text>
            <Description className="mt-2">
              {step === "counter"
                ? "Show your token to the cashier. Your order stays unsent until payment is confirmed."
                : "Pay securely with UPI. Staff will confirm your table before preparing the order."}
            </Description>
            <CheckoutSummary checkout={checkout} />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                nativeButton={false}
                role="link"
                render={<Link href={`${base}/cart`} />}
              >
                Edit order
              </Button>
              <Button variant="outline" onClick={() => go("options")}>
                Change payment
              </Button>
            </div>
          </>
        ) : step === "upi" || step === "more" || step === "upi-id" ? (
          <>
            <Text as="h1" id="payment-heading" variant="title">
              {step === "upi-id"
                ? "Enter your UPI ID"
                : step === "more"
                  ? "More ways to pay"
                  : "Choose your UPI app"}
            </Text>
            <Description className="mt-2">
              Amount to pay now{" "}
              <span className="font-semibold text-foreground">
                <CheckoutMoney value={checkout.total} />
              </span>
            </Description>
            {step === "upi-id" ? (
              <div className="mt-6">
                <label className="mb-2 block text-label font-semibold" htmlFor="checkout-upi-id">
                  UPI ID
                </label>
                <Input
                  id="checkout-upi-id"
                  placeholder="name@bank"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                  inputMode="email"
                  className="text-base"
                  aria-invalid={!!upiError}
                  aria-describedby={upiError ? "upi-id-error" : "upi-id-description"}
                  value={upiId}
                  onChange={(event) => {
                    setUpiId(event.target.value);
                    setUpiError("");
                  }}
                />
                <p id="upi-id-description" className="mt-2 text-caption text-muted-foreground">
                  Enter only your UPI ID. Your PIN stays in your UPI app.
                </p>
                {upiError ? (
                  <p
                    id="upi-id-error"
                    role="alert"
                    className="mt-2 text-caption text-restaurant-error-ink"
                  >
                    {upiError}
                  </p>
                ) : null}
                <Button variant="link" className="mt-3 px-0" onClick={() => go("upi")}>
                  Use a UPI app instead
                </Button>
              </div>
            ) : (
              <>
                <fieldset className="mt-6 space-y-3" disabled={busy}>
                  <legend className="sr-only">UPI app</legend>
                  {visibleApps.map((option) => (
                    <CheckoutChoice
                      key={option.id}
                      name="upi-app"
                      value={option.id}
                      checked={app.id === option.id}
                      onChange={() => updateCheckout({ upiApp: option.id })}
                      title={option.label}
                      description={option.description}
                      leading={<span className="text-heading font-bold">{option.initials}</span>}
                    />
                  ))}
                </fieldset>
                <Button
                  className="mt-3 h-auto min-h-14 w-full justify-between px-5 py-3 whitespace-normal"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    if (step === "upi") {
                      updateCheckout({ upiApp: "paytm" });
                      go("more");
                    } else {
                      updateCheckout({ upiApp: "upi-id" });
                      go("upi-id");
                    }
                  }}
                >
                  <span className="text-left">
                    {step === "upi" ? "Other UPI options" : "Enter a UPI ID"}
                    <span className="mt-1 block text-caption font-normal text-muted-foreground">
                      {step === "upi"
                        ? "Paytm, BHIM or a UPI ID"
                        : "Use an address such as name@bank"}
                    </span>
                  </span>
                  <IconChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </>
            )}
            <Notice
              className="mt-6"
              icon={<IconLock className="size-5" />}
              title="Your PIN stays private"
            >
              We never ask for your UPI PIN. Your order is sent only after confirmed payment.
            </Notice>
            {checkoutPreview ? (
              <Description size="caption" className="mt-3">
                In this preview, payment is simulated. No UPI app will open.
              </Description>
            ) : null}
          </>
        ) : step === "token" || step === "waiting" ? (
          <>
            <div className="py-3 text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-secondary-container text-primary">
                <IconReceipt aria-hidden="true" className="size-8" />
              </span>
              <Text as="h1" id="payment-heading" variant="title" align="center" className="mt-6">
                {step === "token" ? "Show this at the counter" : "Waiting for the cashier"}
              </Text>
              <Description align="center" className="mx-auto mt-2 max-w-[40ch]">
                {step === "token"
                  ? "The cashier will review your items and collect payment. This is not a kitchen order yet."
                  : "The cashier confirms the final items and payment before your order reaches the kitchen."}
              </Description>
            </div>
            <Surface variant="flat" className="mt-6">
              <Text variant="caption" tone="muted">
                Counter token · {checkout.tableLabel}
              </Text>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <Text variant="display" numeric className="min-w-0 break-all">
                  <PreviewReference id={checkout.counterToken} />
                </Text>
                <StatusBadge tone="warning">
                  <CheckoutMoney value={checkout.total} /> due
                </StatusBadge>
              </div>
              <FullPreviewReference id={checkout.counterToken} />
              <p className="mt-4 border-t border-border pt-4 text-caption text-muted-foreground">
                Payment: awaiting cashier · Order: not sent
              </p>
            </Surface>
            <Notice
              className="mt-6"
              tone="warning"
              title="Staff confirms payment"
              icon={<IconLock className="size-5" />}
            >
              Tapping “I’m at the counter” doesn’t mark this order as paid. Please wait for the
              cashier’s confirmation.
            </Notice>
            {checkoutPreview ? (
              <Description size="caption" className="mt-3">
                {isConnectedCustomerPreview(restaurantSlug)
                  ? "Open Cashier in this browser to review the token and confirm the preview payment. This screen updates when the cashier finishes."
                  : "This isolated feedback preview keeps the token pending. It does not update the shared Cashier workspace."}
              </Description>
            ) : null}
            <CheckoutSummary checkout={checkout} />
          </>
        ) : step === "paid" ? (
          <>
            <div className="py-3 text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-restaurant-success-soft text-restaurant-success-ink">
                <IconCheck aria-hidden="true" className="size-9" />
              </span>
              <Text as="h1" id="payment-heading" variant="title" align="center" className="mt-6">
                Payment confirmed
              </Text>
              <Text variant="title" align="center" numeric className="mt-2">
                <CheckoutMoney value={checkout.total} /> paid
              </Text>
              <Description align="center" className="mx-auto mt-2 max-w-[40ch]">
                Your payment is complete. Send your order to the team, with no second payment.
              </Description>
            </div>
            <Surface variant="flat" className="mt-6">
              <div className="flex flex-wrap justify-between gap-3">
                <Text variant="label">
                  {checkout.method === "counter" ? "Paid at counter" : "Paid with UPI"}
                </Text>
                <StatusBadge tone="success">Paid</StatusBadge>
              </div>
              <Description size="caption" className="mt-3 wrap-anywhere">
                Reference: {checkout.paymentReference ?? checkout.counterToken}
              </Description>
            </Surface>
            <Notice
              className="mt-6"
              icon={<IconShieldCheck className="size-5" />}
              title="Next: staff acceptance"
            >
              Payment confirms the money. Your team still confirms the order and table before
              preparation.
            </Notice>
            <CheckoutSummary checkout={checkout} />
          </>
        ) : step === "failed" || step === "canceled" ? (
          <>
            <Text as="h1" id="payment-heading" variant="title">
              {counterCancellation
                ? "Counter token canceled"
                : step === "failed"
                  ? "Payment wasn’t completed"
                  : "Payment was canceled"}
            </Text>
            <Description className="mt-2">
              Your order hasn’t been sent. Your items and instructions are still saved.
            </Description>
            {counterCancellation && (
              <Description className="mt-2">Reason: {counterCancellation.reason}</Description>
            )}
            <CheckoutSummary checkout={checkout} />
            <Notice
              className="mt-6"
              tone="warning"
              title={counterCancellation ? "No payment recorded" : "Check your UPI app first"}
              icon={<IconCreditCard className="size-5" />}
            >
              {counterCancellation
                ? "The cashier canceled this unpaid request. You can review your saved items and choose a payment method for a new request."
                : "If your bank shows a debit or a pending payment, ask staff to check the payment before trying again."}
            </Notice>
          </>
        ) : (
          <>
            <div className="py-3 text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-secondary-container text-primary">
                <IconClockHour3 aria-hidden="true" className="size-8" />
              </span>
              <Text as="h1" id="payment-heading" variant="title" align="center" className="mt-6">
                {step === "processing"
                  ? "Confirming your payment"
                  : "Still waiting for confirmation"}
              </Text>
              <Description align="center" className="mx-auto mt-2 max-w-[40ch]">
                Your order stays unsent while we check the payment result.
              </Description>
            </div>
            <Surface variant="flat" className="mt-6">
              <div className="flex flex-wrap justify-between gap-3">
                <Text variant="heading" numeric>
                  <CheckoutMoney value={checkout.total} />
                </Text>
                <StatusBadge tone="warning">Payment pending</StatusBadge>
              </div>
              <Description size="caption" className="mt-3 wrap-anywhere">
                Reference: {checkout.paymentReference}
              </Description>
              <Description className="mt-3">
                You can return to this payment from Your orders. Your details are saved in this
                browser tab.
              </Description>
            </Surface>
            <Notice
              className="mt-6"
              tone="warning"
              title="Please don’t pay twice"
              icon={<IconShieldCheck className="size-5" />}
            >
              Wait for a confirmed result before making another payment. This screen checks
              automatically while you’re online.
            </Notice>
          </>
        )}
        {!isOnline ? (
          <Notice
            className="mt-6"
            tone="error"
            role="status"
            title="You’re offline"
            icon={<IconWifiOff className="size-5" />}
          >
            Your details are saved. Reconnect to continue or check payment status.
          </Notice>
        ) : null}
        {error ? (
          <Notice className="mt-6" tone="error" role="alert" title="We couldn’t complete that">
            {error}
            {!locked ? (
              <Button
                className="mt-2 px-0"
                variant="link"
                nativeButton={false}
                role="link"
                render={<Link href={`${base}/cart`} />}
              >
                Review cart
              </Button>
            ) : (
              <Button
                className="mt-2 px-0"
                variant="link"
                nativeButton={false}
                role="link"
                render={<Link href={`${base}/request-service`} />}
              >
                Ask staff for help
              </Button>
            )}
          </Notice>
        ) : null}
        <CheckoutPreviewNotice />
      </section>
      <BottomActionBar role="region" aria-label="Payment actions">
        <Button
          size="xl"
          className="h-auto min-h-(--height-xl) w-full py-3 whitespace-normal"
          onClick={action}
          isLoading={busy}
          loadingText={
            step === "paid" || checkout.method === "later" ? "Sending order" : "Please wait"
          }
          disabled={!isOnline}
        >
          {step === "pending" || step === "processing" || step === "waiting" ? (
            <IconRefresh aria-hidden="true" className="size-5" />
          ) : null}
          {actionLabel}
          {showAmount ? (
            <>
              <span aria-hidden="true">·</span>
              <CheckoutMoney value={checkout.total} />
            </>
          ) : null}
          <IconArrowRight aria-hidden="true" className="size-5" />
        </Button>
        <p className="mt-2 text-center text-caption text-muted-foreground">
          {locked
            ? step === "paid"
              ? "Paid · Order not sent yet"
              : "Awaiting payment confirmation"
            : checkout.method === "later"
              ? "No payment due now"
              : "Order not sent yet"}{" "}
          · {checkout.tableLabel}
        </p>
      </BottomActionBar>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </CheckoutFrame>
  );
}
