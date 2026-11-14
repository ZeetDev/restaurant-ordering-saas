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
} from "@workspace/ui/components/m3e/accordion";
import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
  AlertTitle as NativeM3AlertTitle,
} from "@workspace/ui/components/m3e/alert";
import { Badge as NativeM3Badge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Card as NativeM3Card,
  CardContent as NativeM3CardContent,
} from "@workspace/ui/components/m3e/card";
import { Input } from "@workspace/ui/components/m3e/input";
import { RadioGroup } from "@workspace/ui/components/m3e/radio-group";

import {
  isConnectedCustomerPreview,
  useCustomerCart,
  useCustomerCheckout,
} from "@/lib/customer-cart";
import { cartFingerprint, type Checkout, validateCheckout } from "@/lib/customer-checkout";
import { checkoutPreview, customerCheckoutAdapter } from "@/lib/customer-checkout-adapter";

import { BottomActionBar } from "@/components/layout/bottom-action-bar";
import { FullPreviewReference, PreviewReference } from "@/components/preview-reference";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";
import { customerPaymentMethods, customerUpiApps } from "@/data/static/customer-payment";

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
            <h1 id="payment-heading" className={"text-headline-small"}>
              How would you like to pay?
            </h1>
            <p className={"text-body-medium"}>One last step before your order goes to the team.</p>
            <div className="mt-6 flex items-center justify-between gap-4 border-y border-border py-4">
              <p className={"text-body-medium"}>
                This order · {checkout.itemCount} {checkout.itemCount === 1 ? "item" : "items"}
              </p>
              <p className={"text-title-large"}>
                <CheckoutMoney value={checkout.total} />
              </p>
            </div>
            <RadioGroup
              aria-label="Payment method"
              name="payment-method"
              value={checkout.method}
              disabled={busy}
              onValueChange={(value) => updateCheckout({ method: value as Checkout["method"] })}
            >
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

                    disabled={restrictedMethods && option.id !== "later"}

                    title={option.label}
                    description={
                      restrictedMethods && option.id !== "later"
                        ? "Not available at this restaurant"
                        : option.description
                    }
                    badge={
                      option.id === "later" ? (
                        <span className="rounded-full bg-card px-2 py-1 text-body-small font-semibold text-primary">
                          Recommended
                        </span>
                      ) : undefined
                    }
                  />
                ))}
            </RadioGroup>
            <NativeM3Alert variant={"default"} role={"status"}>
              {<IconShieldCheck className="size-5" />}
              <NativeM3AlertTitle>
                {checkout.method === "later"
                  ? "Enjoy now, settle later"
                  : checkout.method === "upi"
                    ? "Pay first, then send"
                    : "Payment confirmed by the cashier"}
              </NativeM3AlertTitle>
              <NativeM3AlertDescription>{method.note}</NativeM3AlertDescription>
            </NativeM3Alert>
            <Accordion aria-label="Order details">
              <AccordionItem value="order-details">
                <AccordionTrigger>Review order details</AccordionTrigger>
                <AccordionContent>
                  <CheckoutSummary checkout={checkout} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </>
        ) : step === "summary" || step === "counter" ? (
          <>
            <h1 id="payment-heading" className={"text-headline-small"}>
              {step === "counter" ? "A token for the counter" : "Review before you pay"}
            </h1>
            <p className={"text-body-medium"}>
              {step === "counter"
                ? "Show your token to the cashier. Your order stays unsent until payment is confirmed."
                : "Pay securely with UPI. Staff will confirm your table before preparing the order."}
            </p>
            <CheckoutSummary checkout={checkout} />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                nativeButton={false}
                role="link"
                render={<Link href={`${base}/cart`} />}
                variant={"outline"}
              >
                Edit order
              </Button>
              <Button onClick={() => go("options")} variant={"outline"}>
                Change payment
              </Button>
            </div>
          </>
        ) : step === "upi" || step === "more" || step === "upi-id" ? (
          <>
            <h1 id="payment-heading" className={"text-headline-small"}>
              {step === "upi-id"
                ? "Enter your UPI ID"
                : step === "more"
                  ? "More ways to pay"
                  : "Choose your UPI app"}
            </h1>
            <p className={"text-body-medium"}>
              Amount to pay now{" "}
              <span className="font-semibold text-foreground">
                <CheckoutMoney value={checkout.total} />
              </span>
            </p>
            {step === "upi-id" ? (
              <div className="mt-6">
                <label
                  className="mb-2 block text-label-large font-semibold"
                  htmlFor="checkout-upi-id"
                >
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
                  aria-invalid={!!upiError}
                  aria-describedby={upiError ? "upi-id-error" : "upi-id-description"}
                  value={upiId}
                  onChange={(event) => {
                    setUpiId(event.target.value);
                    setUpiError("");
                  }}
                ></Input>
                <p id="upi-id-description" className="mt-2 text-body-small text-muted-foreground">
                  Enter only your UPI ID. Your PIN stays in your UPI app.
                </p>
                {upiError ? (
                  <p
                    id="upi-id-error"
                    role="alert"
                    className="mt-2 text-body-small text-on-error-container"
                  >
                    {upiError}
                  </p>
                ) : null}
                <Button onClick={() => go("upi")} variant={"link"}>
                  Use a UPI app instead
                </Button>
              </div>
            ) : (
              <>
                <RadioGroup
                  aria-label="UPI app"
                  name="upi-app"
                  value={app.id}
                  disabled={busy}
                  onValueChange={(value) => updateCheckout({ upiApp: value as Checkout["upiApp"] })}
                >
                  {visibleApps.map((option) => (
                    <CheckoutChoice
                      key={option.id}
                      name="upi-app"
                      value={option.id}

                      title={option.label}
                      description={option.description}
                      leading={
                        <span className="text-title-large font-bold">{option.initials}</span>
                      }
                    />
                  ))}
                </RadioGroup>
                <Button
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
                  variant={"outline"}
                >
                  <span className="text-left">
                    {step === "upi" ? "Other UPI options" : "Enter a UPI ID"}
                    <span className="mt-1 block text-body-small font-normal text-muted-foreground">
                      {step === "upi"
                        ? "Paytm, BHIM or a UPI ID"
                        : "Use an address such as name@bank"}
                    </span>
                  </span>
                  <IconChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </>
            )}
            <NativeM3Alert variant={"default"} role={"status"}>
              {<IconLock className="size-5" />}
              <NativeM3AlertTitle>{"Your PIN stays private"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                We never ask for your UPI PIN. Your order is sent only after confirmed payment.
              </NativeM3AlertDescription>
            </NativeM3Alert>
            {checkoutPreview ? (
              <p className={"text-body-small"}>
                In this preview, payment is simulated. No UPI app will open.
              </p>
            ) : null}
          </>
        ) : step === "token" || step === "waiting" ? (
          <>
            <div className="py-3 text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-secondary-container text-primary">
                <IconReceipt aria-hidden="true" className="size-8" />
              </span>
              <h1 id="payment-heading" className={"text-headline-small"}>
                {step === "token" ? "Show this at the counter" : "Waiting for the cashier"}
              </h1>
              <p className={"text-body-medium"}>
                {step === "token"
                  ? "The cashier will review your items and collect payment. This is not a kitchen order yet."
                  : "The cashier confirms the final items and payment before your order reaches the kitchen."}
              </p>
            </div>
            <NativeM3Card variant={"outlined"}>
              <NativeM3CardContent>
                <p className={"text-body-small"}>Counter token · {checkout.tableLabel}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className={"text-headline-large"}>
                    <PreviewReference id={checkout.counterToken} />
                  </p>
                  <NativeM3Badge variant={"tertiary"}>
                    <CheckoutMoney value={checkout.total} /> due
                  </NativeM3Badge>
                </div>
                <FullPreviewReference id={checkout.counterToken} />
                <p className="mt-4 border-t border-border pt-4 text-body-small text-muted-foreground">
                  Payment: awaiting cashier · Order: not sent
                </p>
              </NativeM3CardContent>
            </NativeM3Card>
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              {<IconLock className="size-5" />}
              <NativeM3AlertTitle>{"Staff confirms payment"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Tapping “I’m at the counter” doesn’t mark this order as paid. Please wait for the
                cashier’s confirmation.
              </NativeM3AlertDescription>
            </NativeM3Alert>
            {checkoutPreview ? (
              <p className={"text-body-small"}>
                {isConnectedCustomerPreview(restaurantSlug)
                  ? "Open Cashier in this browser to review the token and confirm the preview payment. This screen updates when the cashier finishes."
                  : "This isolated feedback preview keeps the token pending. It does not update the shared Cashier workspace."}
              </p>
            ) : null}
            <CheckoutSummary checkout={checkout} />
          </>
        ) : step === "paid" ? (
          <>
            <div className="py-3 text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
                <IconCheck aria-hidden="true" className="size-9" />
              </span>
              <h1 id="payment-heading" className={"text-headline-small"}>
                Payment confirmed
              </h1>
              <p className={"text-headline-small"}>
                <CheckoutMoney value={checkout.total} /> paid
              </p>
              <p className={"text-body-medium"}>
                Your payment is complete. Send your order to the team, with no second payment.
              </p>
            </div>
            <NativeM3Card variant={"outlined"}>
              <NativeM3CardContent>
                <div className="flex flex-wrap justify-between gap-3">
                  <p className={"text-label-large"}>
                    {checkout.method === "counter" ? "Paid at counter" : "Paid with UPI"}
                  </p>
                  <NativeM3Badge variant={"secondary"}>Paid</NativeM3Badge>
                </div>
                <p className={"text-body-small"}>
                  Reference: {checkout.paymentReference ?? checkout.counterToken}
                </p>
              </NativeM3CardContent>
            </NativeM3Card>
            <NativeM3Alert variant={"default"} role={"status"}>
              {<IconShieldCheck className="size-5" />}
              <NativeM3AlertTitle>{"Next: staff acceptance"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Payment confirms the money. Your team still confirms the order and table before
                preparation.
              </NativeM3AlertDescription>
            </NativeM3Alert>
            <CheckoutSummary checkout={checkout} />
          </>
        ) : step === "failed" || step === "canceled" ? (
          <>
            <h1 id="payment-heading" className={"text-headline-small"}>
              {counterCancellation
                ? "Counter token canceled"
                : step === "failed"
                  ? "Payment wasn’t completed"
                  : "Payment was canceled"}
            </h1>
            <p className={"text-body-medium"}>
              Your order hasn’t been sent. Your items and instructions are still saved.
            </p>
            {counterCancellation && (
              <p className={"text-body-medium"}>Reason: {counterCancellation.reason}</p>
            )}
            <CheckoutSummary checkout={checkout} />
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              {<IconCreditCard className="size-5" />}
              <NativeM3AlertTitle>
                {counterCancellation ? "No payment recorded" : "Check your UPI app first"}
              </NativeM3AlertTitle>
              <NativeM3AlertDescription>
                {counterCancellation
                  ? "The cashier canceled this unpaid request. You can review your saved items and choose a payment method for a new request."
                  : "If your bank shows a debit or a pending payment, ask staff to check the payment before trying again."}
              </NativeM3AlertDescription>
            </NativeM3Alert>
          </>
        ) : (
          <>
            <div className="py-3 text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-secondary-container text-primary">
                <IconClockHour3 aria-hidden="true" className="size-8" />
              </span>
              <h1 id="payment-heading" className={"text-headline-small"}>
                {step === "processing"
                  ? "Confirming your payment"
                  : "Still waiting for confirmation"}
              </h1>
              <p className={"text-body-medium"}>
                Your order stays unsent while we check the payment result.
              </p>
            </div>
            <NativeM3Card variant={"outlined"}>
              <NativeM3CardContent>
                <div className="flex flex-wrap justify-between gap-3">
                  <p className={"text-title-large"}>
                    <CheckoutMoney value={checkout.total} />
                  </p>
                  <NativeM3Badge variant={"tertiary"}>Payment pending</NativeM3Badge>
                </div>
                <p className={"text-body-small"}>Reference: {checkout.paymentReference}</p>
                <p className={"text-body-medium"}>
                  You can return to this payment from Your orders. Your details are saved in this
                  browser tab.
                </p>
              </NativeM3CardContent>
            </NativeM3Card>
            <NativeM3Alert variant={"tertiary"} role={"status"}>
              {<IconShieldCheck className="size-5" />}
              <NativeM3AlertTitle>{"Please don’t pay twice"}</NativeM3AlertTitle>
              <NativeM3AlertDescription>
                Wait for a confirmed result before making another payment. This screen checks
                automatically while you’re online.
              </NativeM3AlertDescription>
            </NativeM3Alert>
          </>
        )}
        {!isOnline ? (
          <NativeM3Alert variant={"destructive"} role={"status"}>
            {<IconWifiOff className="size-5" />}
            <NativeM3AlertTitle>{"You’re offline"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              Your details are saved. Reconnect to continue or check payment status.
            </NativeM3AlertDescription>
          </NativeM3Alert>
        ) : null}
        {error ? (
          <NativeM3Alert variant={"destructive"} role={"alert"}>
            <NativeM3AlertTitle>{"We couldn’t complete that"}</NativeM3AlertTitle>
            <NativeM3AlertDescription>
              {error}
              {!locked ? (
                <Button
                  nativeButton={false}
                  role="link"
                  render={<Link href={`${base}/cart`} />}
                  variant={"link"}
                >
                  Review cart
                </Button>
              ) : (
                <Button
                  nativeButton={false}
                  role="link"
                  render={<Link href={`${base}/request-service`} />}
                  variant={"link"}
                >
                  Ask staff for help
                </Button>
              )}
            </NativeM3AlertDescription>
          </NativeM3Alert>
        ) : null}
        <CheckoutPreviewNotice />
      </section>
      <BottomActionBar role="region" aria-label="Payment actions">
        <Button onClick={action} disabled={!isOnline || busy} aria-busy={busy}>
          {busy ? (
            step === "paid" || checkout.method === "later" ? (
              "Sending order"
            ) : (
              "Please wait"
            )
          ) : (
            <>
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
            </>
          )}
        </Button>
        <p className="mt-2 text-center text-body-small text-muted-foreground">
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
