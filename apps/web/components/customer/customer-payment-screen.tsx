"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/m3e/accordion";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { RadioGroup } from "@workspace/ui/components/m3e/radio-group";
import { Shape } from "@workspace/ui/components/m3e/shape";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  isConnectedCustomerPreview,
  useCustomerCart,
  useCustomerCheckout,
} from "@/lib/customer-cart";
import { cartFingerprint, type Checkout, validateCheckout } from "@/lib/customer-checkout";
import { customerCheckoutAdapter } from "@/lib/customer-checkout-adapter";

import { BottomActionBar } from "@/components/layout/bottom-action-bar";
import { FullPreviewReference, PreviewReference } from "@/components/preview-reference";

import { customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";
import { customerPaymentMethods, customerUpiApps } from "@/data/static/customer-payment";

import {
  CheckoutChoice,
  CheckoutFrame,
  CheckoutLoading,
  CheckoutMoney,
  CheckoutPreviewNotice,
  CheckoutSummary,
  MissingCheckout,
} from "./customer-checkout-parts";

const paymentIcons = { later: "schedule", upi: "payments", counter: "receipt_long" } as const;

function PaymentHeading({ children, description }: { children: ReactNode; description?: string }) {
  return (
    <div className="space-y-1.5">
      <Typography as="h1" variant="H1" id="payment-heading" className="text-pretty">
        {children}
      </Typography>
      {description ? (
        <Typography variant="B2" tone="muted">
          {description}
        </Typography>
      ) : null}
    </div>
  );
}

function PaymentStatus({
  icon,
  title,
  description,
  tone = "info",
  children,
}: {
  icon: string;
  title: string;
  description: string;
  tone?: "info" | "warning" | "success" | "error";
  children?: ReactNode;
}) {
  const palette = {
    info: "bg-primary-container text-on-primary-container",
    warning: "bg-tertiary-container text-on-tertiary-container",
    success: "bg-secondary-container text-on-secondary-container",
    error: "bg-error-container text-on-error-container",
  }[tone];
  return (
    <div className={`grid justify-items-start gap-3 rounded-3xl p-4 sm:p-6 ${palette}`}>
      <Shape
        name={tone === "success" ? "6-sided-cookie" : "4-sided-cookie"}
        className="grid size-14 place-items-center bg-surface-container-low text-primary motion-reduce:transition-none"
      >
        <Icon name={icon} size={28} />
      </Shape>
      <Typography as="h1" id="payment-heading" variant="H1" className="text-pretty">
        {title}
      </Typography>
      <Typography variant="B2" className="max-w-prose">
        {description}
      </Typography>
      {children}
    </div>
  );
}

function PaymentFacts({ payment, amount }: { payment: string; amount: number }) {
  return (
    <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-3 rounded-xl bg-surface-container-low p-3 text-on-surface">
      <div>
        <Typography as="dt" variant="Caption" tone="muted">
          Payment
        </Typography>
        <Typography as="dd" variant="S3">
          {payment}
        </Typography>
        <Typography as="dd" variant="B2">
          <CheckoutMoney value={amount} />
        </Typography>
      </div>
      <div>
        <Typography as="dt" variant="Caption" tone="muted">
          Order
        </Typography>
        <Typography as="dd" variant="S3">
          Not sent
        </Typography>
      </div>
    </dl>
  );
}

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
  const checkoutHref = `${base}/checkout`;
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
        ? checkoutHref
        : step === "failed" || step === "canceled"
          ? `${base}/cart`
          : step === "upi-id"
            ? `${checkoutHref}?step=more`
            : step === "more"
              ? `${checkoutHref}?step=upi`
              : `${checkoutHref}?step=summary`;

  function go(next: PaymentStep) {
    setError("");
    router.push(next === "options" ? checkoutHref : `${checkoutHref}?step=${next}`);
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
          router.replace(`${checkoutHref}?step=paid`);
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
  }, [checkout, isOnline, checkoutHref, router, updateCheckout]);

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
          router.replace(`${base}/orders/${checkout.orderId}?confirmed=1`);
          return;
        }
        const order = await customerCheckoutAdapter.submitOrder(checkout);
        completeCheckout(order);
        hapticFeedback("success");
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
        if (result.paymentStatus === "paid") hapticFeedback("success");
        setAnnouncement(
          result.paymentStatus === "paid"
            ? "Payment confirmed."
            : result.paymentStatus === "canceled"
              ? "The cashier canceled this unpaid token. Your items are saved."
              : "Payment is still awaiting confirmation. Please don’t pay again.",
        );
      }
    } catch (cause) {
      hapticFeedback("error");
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
  let showAmount = false;
  if (step === "options") {
    actionLabel = method.action;
    showAmount = true;
    action = () =>
      checkout.method === "later"
        ? void run("send")
        : go(checkout.method === "counter" ? "counter" : "summary");
  } else if (step === "summary") {
    actionLabel = "Choose UPI method";
    showAmount = true;
    action = () => go("upi");
  } else if (step === "upi" || step === "more" || step === "upi-id") {
    actionLabel = step === "upi-id" ? "Request payment" : `Pay with ${app.label}`;
    showAmount = true;
    action = () => void run("pay");
  } else if (step === "counter") {
    actionLabel = "Get counter token";
    showAmount = true;
    action = () => void run("token");
  } else if (step === "token") {
    actionLabel = "I’m at the counter";
    action = () => go("waiting");
  } else if (step === "processing" || step === "pending" || step === "waiting") {
    actionLabel = "Check payment status";
    action = () => void run("check");
  } else if (step === "paid") {
    actionLabel = "Send paid order";
    action = () => void run("send");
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
  }

  const waiting = step === "processing" || step === "pending" || step === "waiting";
  const busyLabel = waiting
    ? "Checking…"
    : step === "paid" || checkout.method === "later"
      ? "Sending order…"
      : "Please wait…";

  return (
    <CheckoutFrame restaurantSlug={restaurantSlug} title={titles[step]} backHref={backHref}>
      <section
        className="space-y-5 px-4 pt-5 pb-6 min-[375px]:px-5 sm:px-6 sm:pt-6"
        aria-labelledby="payment-heading"
      >
        {step === "options" ? (
          <>
            <PaymentHeading>How would you like to pay?</PaymentHeading>
            <div className="grid gap-4 min-[700px]:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] min-[700px]:items-start">
              <RadioGroup
                aria-label="Payment method"
                name="payment-method"
                value={checkout.method}
                disabled={busy}
                onValueChange={(value) => {
                  updateCheckout({ method: value as Checkout["method"] });
                  hapticFeedback("selection");
                }}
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
                          ? "Unavailable at this restaurant"
                          : option.description
                      }
                      leading={<Icon name={paymentIcons[option.id]} />}
                    />
                  ))}
              </RadioGroup>
              <div className="min-w-0 space-y-3">
                <div className="grid gap-1 rounded-2xl bg-primary-container p-4 text-on-primary-container">
                  <Typography variant="S3">Order total</Typography>
                  <Typography as="div" variant="Total">
                    <CheckoutMoney value={checkout.total} />
                  </Typography>
                  <Typography variant="B2">{method.note}</Typography>
                </div>
                <Accordion aria-label="Order details">
                  <AccordionItem value="order-details">
                    <AccordionTrigger>Review order details</AccordionTrigger>
                    <AccordionContent>
                      <CheckoutSummary checkout={checkout} />
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </div>
          </>
        ) : step === "summary" || step === "counter" ? (
          <>
            <PaymentHeading
              description={
                step === "counter"
                  ? "Take your token to the cashier. Your order goes to the kitchen after they confirm payment."
                  : "After UPI confirms your payment, send the order to the restaurant."
              }
            >
              {step === "counter" ? "Review counter payment" : "Review before you pay"}
            </PaymentHeading>
            <CheckoutSummary checkout={checkout} />
            <div className="flex flex-wrap gap-2">
              <Button
                nativeButton={false}
                role="link"
                render={<Link href={`${base}/cart`} />}
                variant="outline"
                size="sm"
              >
                Edit cart
              </Button>
              <Button onClick={() => go("options")} variant="outline" size="sm">
                Change payment
              </Button>
            </div>
          </>
        ) : step === "upi" || step === "more" || step === "upi-id" ? (
          <>
            <PaymentHeading>
              {step === "upi-id"
                ? "Enter your UPI ID"
                : step === "more"
                  ? "More UPI options"
                  : "Choose your UPI app"}
            </PaymentHeading>
            {step === "upi-id" ? (
              <div className="max-w-sm space-y-2">
                <Typography as="label" htmlFor="checkout-upi-id" variant="S3">
                  UPI ID
                </Typography>
                <Input
                  id="checkout-upi-id"
                  leftIcon={<Icon name="payments" />}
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
                />
                {upiError ? (
                  <Typography id="upi-id-error" role="alert" variant="B2" tone="error">
                    {upiError}
                  </Typography>
                ) : (
                  <Typography id="upi-id-description" variant="B2" tone="muted">
                    Your UPI PIN stays in your payment app.
                  </Typography>
                )}
                <Button onClick={() => go("upi")} variant="ghost" size="sm">
                  Choose an app instead
                </Button>
              </div>
            ) : (
              <>
                <RadioGroup
                  aria-label="UPI app"
                  name="upi-app"
                  value={app.id}
                  disabled={busy}
                  onValueChange={(value) => {
                    updateCheckout({ upiApp: value as Checkout["upiApp"] });
                    hapticFeedback("selection");
                  }}
                >
                  {visibleApps.map((option) => (
                    <CheckoutChoice
                      key={option.id}
                      name="upi-app"
                      value={option.id}
                      title={option.label}
                      description={option.description}
                      leading={
                        <Typography as="span" variant="S2">
                          {option.initials}
                        </Typography>
                      }
                    />
                  ))}
                </RadioGroup>
                <Button
                  disabled={busy}
                  onClick={() => {
                    hapticFeedback("tap");
                    if (step === "upi") {
                      updateCheckout({ upiApp: "paytm" });
                      go("more");
                    } else {
                      updateCheckout({ upiApp: "upi-id" });
                      go("upi-id");
                    }
                  }}
                  variant="outline"
                >
                  {step === "upi" ? "Other UPI options" : "Use a UPI ID"}
                  <Icon name="chevron_right" />
                </Button>
              </>
            )}
          </>
        ) : step === "token" || step === "waiting" ? (
          <>
            <PaymentStatus
              icon="receipt_long"
              title={step === "token" ? "Show this at the counter" : "Waiting for the cashier"}
              description="The cashier confirms payment before sending your order to the kitchen."
            >
              <div className="w-full min-w-0 rounded-xl bg-surface-container-low p-3 text-on-surface sm:p-4">
                <Typography variant="Caption" tone="muted">
                  Counter token
                </Typography>
                <Typography as="div" variant="Display" className="wrap-anywhere">
                  <PreviewReference id={checkout.counterToken} />
                </Typography>
                <FullPreviewReference id={checkout.counterToken} />
              </div>
            </PaymentStatus>
            <PaymentFacts payment="Awaiting cashier" amount={checkout.total} />
            {customerDesignPreview && isConnectedCustomerPreview(restaurantSlug) ? (
              <Typography variant="B2" tone="muted">
                In the preview, confirm this token in the Cashier panel.
              </Typography>
            ) : null}
            <CheckoutSummary checkout={checkout} />
          </>
        ) : step === "paid" ? (
          <>
            <PaymentStatus
              icon="check"
              title="Payment confirmed"
              tone="success"
              description="Send your paid order to the restaurant. You won’t be charged again."
            />
            <PaymentFacts
              payment={checkout.method === "counter" ? "Paid at counter" : "Paid with UPI"}
              amount={checkout.total}
            />
            {checkout.paymentReference || checkout.counterToken ? (
              <Typography variant="B2" tone="muted" className="wrap-anywhere">
                Reference: {checkout.paymentReference ?? checkout.counterToken}
              </Typography>
            ) : null}
            <CheckoutSummary checkout={checkout} />
          </>
        ) : step === "failed" || step === "canceled" ? (
          <>
            <PaymentStatus
              icon="warning"
              tone={step === "failed" ? "error" : "warning"}
              title={
                counterCancellation
                  ? "Counter token canceled"
                  : step === "failed"
                    ? "Payment didn’t go through"
                    : "Payment canceled"
              }
              description="Your order is still in your cart."
            />
            {counterCancellation ? (
              <Typography variant="B2">{counterCancellation.reason}</Typography>
            ) : (
              <Typography variant="B2" tone="muted">
                If your bank shows a debit or pending payment, ask staff to check it before you try
                again.
              </Typography>
            )}
            <CheckoutSummary checkout={checkout} />
          </>
        ) : (
          <>
            <PaymentStatus
              icon="schedule"
              tone="warning"
              title={step === "processing" ? "Confirming your payment" : "Payment still pending"}
              description="Wait for confirmation before trying another payment. You can return here from Orders."
            />
            <PaymentFacts payment="Pending" amount={checkout.total} />
            {checkout.paymentReference ? (
              <Typography variant="B2" tone="muted" className="wrap-anywhere">
                Reference: {checkout.paymentReference}
              </Typography>
            ) : null}
          </>
        )}

        {!isOnline ? (
          <Alert variant="destructive" role="status">
            <Icon name="wifi_off" />
            <AlertTitle>You’re offline</AlertTitle>
            <AlertDescription>Your details are saved. Reconnect to continue.</AlertDescription>
          </Alert>
        ) : null}
        {error ? (
          <Alert variant="destructive" role="alert">
            <Icon name="warning" />
            <AlertTitle>We couldn’t complete that</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
            <div>
              <Button
                nativeButton={false}
                role="link"
                render={<Link href={locked ? `${base}/request-service` : `${base}/cart`} />}
                variant="ghost"
                size="sm"
              >
                {locked ? "Ask staff" : "Review cart"}
              </Button>
            </div>
          </Alert>
        ) : null}
        <CheckoutPreviewNotice />
      </section>

      <BottomActionBar role="region" aria-label="Payment actions">
        {showAmount ? (
          <div>
            <Typography variant="Caption" tone="muted">
              {checkout.method === "later" ? "Order total" : "Amount due"}
            </Typography>
            <Typography as="div" variant="S2">
              <CheckoutMoney value={checkout.total} />
            </Typography>
          </div>
        ) : null}
        <Button
          onClick={() => {
            hapticFeedback("tap");
            action();
          }}
          disabled={!isOnline || busy || !!checkout.orderId}
          aria-busy={busy}
        >
          {busy ? busyLabel : actionLabel}
          <Icon name={waiting ? "refresh" : "arrow_forward"} />
        </Button>
      </BottomActionBar>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </CheckoutFrame>
  );
}
