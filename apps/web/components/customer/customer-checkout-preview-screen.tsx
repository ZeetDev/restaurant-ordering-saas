"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  IconAlertCircle,
  IconCheck,
  IconReceipt,
  IconToolsKitchen2,
  IconWifiOff,
  IconZoomCancel,
} from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/m3e/button";

import {
  clearCustomerDesignCart,
  restoreCheckoutPreview,
  restoreVisitPreview,
  useCustomerSessionReady,
} from "@/lib/customer-cart";
import { createCheckout, type CustomerOrder } from "@/lib/customer-checkout";

import {
  customerCheckoutOrderingScreens,
  customerCheckoutPreviewBase,
  customerCheckoutPreviewSlug,
  customerCheckoutScenarios,
} from "@/data/static/customer-checkout-preview";
import { customerDesignCart, customerDesignFeedback } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";
import { customerVisitPreviewScenarios } from "@/data/static/customer-visit";

import { CustomerStateScreen } from "./customer-state-screen";

export function CustomerCheckoutPreviewScreen() {
  const ready = useCustomerSessionReady();
  const router = useRouter();
  const [feedbackId, setFeedbackId] = useState("");
  const feedback = customerDesignFeedback.find((screen) => screen.id === feedbackId);
  function prepareOrderingPreview() {
    restoreCheckoutPreview(
      createCheckout(
        customerMenu,
        customerCheckoutPreviewSlug,
        { ...customerDesignCart },
        {},
        { instructions: "", needsCutlery: false },
      ),
    );
    restoreVisitPreview(customerCheckoutPreviewSlug, {});
  }
  function handlePreview(id: string, now: number) {
    if (id === "something-wrong") {
      setFeedbackId("unexpected-error");
      return;
    }
    const checkout = createCheckout(
      customerMenu,
      "checkout-preview",
      { "paneer-tikka": 1, "fresh-lime-soda": 1 },
      { "paneer-tikka": "No garlic, please." },
      { instructions: "Serve the drinks first, please.", needsCutlery: true },
    );
    restoreVisitPreview("checkout-preview", {});
    const visitState = customerVisitPreviewScenarios.some((scenario) => scenario.id === id);
    if (visitState) {
      const order: CustomerOrder = {
        ...checkout,
        orderId: "R-PREVIEW",
        submittedAt: now,
        status: "served",
      };
      restoreCheckoutPreview(checkout, order);
      if (id === "bill-requested") {
        restoreVisitPreview("checkout-preview", { billStatus: "requested", billRequestedAt: now });
      } else if (id === "bill-settling") {
        restoreVisitPreview("checkout-preview", {
          billStatus: "settling",
          billRequestedAt: now - 5000,
        });
      } else if (id === "visit-complete") {
        restoreVisitPreview("checkout-preview", {
          billStatus: "paid",
          completedAt: now,
          status: "complete",
        });
      } else if (id === "ordering-paused") {
        restoreVisitPreview("checkout-preview", { status: "ordering-paused" });
      } else if (id === "visit-ended") {
        restoreVisitPreview("checkout-preview", { status: "ended" });
      } else if (id === "table-resetting") {
        restoreVisitPreview("checkout-preview", { status: "resetting" });
      } else if (id === "request-sent") {
        restoreVisitPreview("checkout-preview", {
          lastServiceRequest: {
            id: "SERVICE-PREVIEW",
            label: "Water",
            message: "Two glasses, please.",
            optionId: "water",
            sentAt: now,
          },
        });
      } else {
        restoreVisitPreview("checkout-preview", {});
      }
      if (id === "request-sent") router.push("/r/checkout-preview/request-service");
      else if (id === "something-wrong") router.push("/r/checkout-preview/error-preview");
      else if (["table-bill", "bill-requested", "bill-settling"].includes(id))
        router.push("/r/checkout-preview/bill");
      else router.push("/r/checkout-preview");
      return;
    }
    const orderState = [
      "sent",
      "paid-sent",
      "awaiting-staff",
      "preparing",
      "served",
      "rejected",
      "refund-pending",
      "refunded",
    ].includes(id);
    if (id !== "options" && id !== "restricted" && !orderState)
      checkout.method = ["counter", "token", "waiting", "counter-paid"].includes(id)
        ? "counter"
        : "upi";
    if (["token", "waiting", "counter-paid"].includes(id)) checkout.counterToken = "A104";
    if (["paid", "counter-paid", "paid-sent", "refund-pending", "refunded"].includes(id)) {
      checkout.method = id === "counter-paid" ? "counter" : "upi";
      checkout.paymentStatus = "paid";
      checkout.paymentReference = "PREVIEW-8F21";
    } else if (["processing", "pending", "token", "waiting"].includes(id)) {
      checkout.paymentStatus = "pending";
      checkout.paymentReference = "PREVIEW-8F21";
      // Keep the pending fixture unresolved; it isn't a real payment attempt.
      checkout.paymentStartedAt = now + 24 * 60 * 60 * 1000;
    } else if (id === "failed" || id === "canceled") checkout.paymentStatus = id;
    if (orderState) {
      const order: CustomerOrder = {
        ...checkout,
        orderId: "R-PREVIEW",
        submittedAt: now,
        status:
          id === "preparing" || id === "served" || id === "rejected"
            ? id
            : id.startsWith("refund")
              ? "rejected"
              : "awaiting-staff",
      };
      if (order.status === "rejected")
        order.rejectionReason =
          "Paneer tikka became unavailable before the team could accept this order.";
      if (id === "refund-pending" || id === "refunded")
        order.refundStatus = id === "refunded" ? "refunded" : "pending";
      restoreCheckoutPreview(checkout, order);
      router.push(
        `/r/checkout-preview/orders/R-PREVIEW${id.endsWith("sent") ? "?confirmed=1" : ""}`,
      );
    } else {
      restoreCheckoutPreview(checkout);
      router.push(`/r/checkout-preview/payment?step=${id === "counter-paid" ? "paid" : id}`);
    }
  }
  const scenarios = [...customerCheckoutScenarios, ...customerVisitPreviewScenarios];
  const groups = [...new Set(scenarios.map((scenario) => scenario.group))];
  if (feedback)
    return (
      <CustomerStateScreen
        title={feedback.title}
        description={feedback.description}
        statusLabel={feedback.label}
        icon={
          feedback.id === "counter-complete" ? (
            <IconCheck className="size-8" />
          ) : feedback.id === "welcome" ? (
            <IconToolsKitchen2 className="size-8" />
          ) : feedback.id === "connection-lost" ? (
            <IconWifiOff className="size-8" />
          ) : feedback.id === "no-results" ? (
            <IconZoomCancel className="size-8" />
          ) : feedback.id === "request-confirmation" ? (
            <IconReceipt className="size-8" />
          ) : (
            <IconAlertCircle className="size-8" />
          )
        }
        tone={
          feedback.id === "counter-complete"
            ? "success"
            : feedback.id === "unexpected-error" || feedback.id === "connection-lost"
              ? "error"
              : "brand"
        }
        actions={
          <>
            <Button
              nativeButton={false}
              role="link"
              disabled={!ready}
              render={
                <Link
                  href={`${customerCheckoutPreviewBase}${feedback.destination}`}
                  onClick={prepareOrderingPreview}
                />
              }
            >
              {feedback.action}
            </Button>
            <Button onClick={() => setFeedbackId("")} variant={"outline"}>
              All design screens
            </Button>
          </>
        }
      >
        <p className={"text-body-medium"}>{feedback.message}</p>
        <p className={"text-body-small"}>Static design preview · No real action has taken place.</p>
      </CustomerStateScreen>
    );
  return (
    <main className="mx-auto max-w-205 px-5 py-10 sm:px-6">
      <h1 className={"text-headline-small"}>Customer checkout preview</h1>
      <p className={"text-body-medium"}>
        Open a screen with sample order data. These scenarios use a separate preview cart and are
        used only for design review. No real orders, requests, or payments are created.
      </p>
      <section className="mt-8">
        <h2 className={"text-title-large"}>Ordering screens</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {customerCheckoutOrderingScreens.map(({ label, href }) => (
            <Button
              key={href}
              disabled={!ready}
              nativeButton={false}
              role="link"
              render={<Link href={href} onClick={prepareOrderingPreview} />}
              variant={"outline"}
            >
              {label}
            </Button>
          ))}
          <Button
            disabled={!ready}
            onClick={() => {
              const checkout = createCheckout(
                customerMenu,
                "checkout-preview",
                { ...customerDesignCart },
                {},
                { instructions: "", needsCutlery: false },
              );
              restoreCheckoutPreview(checkout);
              restoreVisitPreview("checkout-preview", {});
              clearCustomerDesignCart("checkout-preview");
              router.push("/r/checkout-preview/cart");
            }}
            variant={"outline"}
          >
            Empty cart
          </Button>
        </div>
      </section>
      <section className="mt-8">
        <h2 className={"text-title-large"}>Standalone feedback screens</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {customerDesignFeedback.map((screen) => (
            <Button key={screen.id} onClick={() => setFeedbackId(screen.id)} variant={"outline"}>
              {screen.label}
            </Button>
          ))}
        </div>
      </section>
      {groups.map((group) => (
        <section key={group} className="mt-8">
          <h2 className={"text-title-large"}>{group}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {scenarios
              .filter((scenario) => scenario.group === group)
              .map((scenario) => (
                <Button
                  key={scenario.id}
                  disabled={!ready}
                  onClick={() => handlePreview(scenario.id, Date.now())}
                  variant={"outline"}
                >
                  {scenario.label}
                </Button>
              ))}
          </div>
        </section>
      ))}
    </main>
  );
}
