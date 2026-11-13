"use client";

import { createContext, type ReactNode, useContext } from "react";

import { useIdleTimeout } from "@workspace/ui/hooks/use-idle-timeout";

import {
  cashierBalance,
  type CashierPaymentDraft,
  closeCashierPreview,
  emptyCashierPaymentDraft,
  settleCashierPreview,
} from "@/lib/cashier-bills";
import { completeToken, type TokenDraft } from "@/lib/cashier-counter-tokens";
import { buildCashierHistory } from "@/lib/cashier-history";
import { previewCounterTokens } from "@/lib/restaurant-kitchen";
import { restaurantPreview } from "@/lib/restaurant-preview";
import type { PreviewCommand } from "@/lib/restaurant-preview-model";
import {
  type CashierPreviewState,
  emptyVisitClosureIssue,
  previewBill,
  previewBills,
} from "@/lib/restaurant-preview-model";
import { serviceAccess } from "@/lib/service-workspace";
import { useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { type CashierRequestedBill } from "@/data/static/cashier-bill-requests";
import { type CashierPreviewRecord } from "@/data/static/cashier-dashboard";
import { type CashierReceipt } from "@/data/static/cashier-history";
import { cashierIdleTimeoutMs, type CashierPreferences } from "@/data/static/cashier-settings";

type PreviewState = CashierPreviewState;
type CashierPreview = PreviewState & {
  tokens: ReturnType<typeof useRestaurantPreview>["tokens"];
  paymentDefaults: CashierPaymentDraft;
  bills: CashierRequestedBill[];
  openVisits: readonly CashierPreviewRecord[];
  history: CashierReceipt[];
  startSettlement: (id: string) => string | null;
  emptyVisitIds: readonly string[];
  emptyVisitIssue: (id: string) => string | null;
  closeEmptyVisit: (id: string) => string | null;
  cancelBill: (id: string) => string | null;
  savePreferences: (preferences: CashierPreferences) => void;
  setSession: (session: PreviewState["session"]) => void;
  tokenCount: number;
  setTokenDraft: (id: string, draft: TokenDraft) => string | null;
  submitToken: (
    id: string,
    draft: TokenDraft,
    outcome: "recorded" | "pending" | "failed",
  ) => string | null;
  resolveToken: (id: string, received: boolean) => string | null;
  cancelToken: (id: string, reason: string) => string | null;
  billCount: number;
  setDraft: (id: string, draft: CashierPaymentDraft) => void;
  recordPayment: (
    id: string,
    outcome: "recorded" | "pending" | "failed",
    expected: number,
  ) => string | null;
  resolvePending: (id: string, received: boolean) => string | null;
  closeVisit: (id: string) => string | null;
  reset: () => void;
};
const CashierPreviewContext = createContext<CashierPreview | null>(null);

function withReceivedPayment(
  state: PreviewState,
  receiptId: string,
  method: CashierPaymentDraft["method"],
) {
  return {
    ...state,
    lastPaymentMethod: method,
    receiptPrints: state.preferences.printReceiptAfterPayment
      ? {
          ...state.receiptPrints,
          [receiptId]: {
            copies: state.preferences.receiptCopies,
            paperWidth: state.preferences.paperWidth,
          },
        }
      : state.receiptPrints,
  };
}

export function CashierPreviewProvider({
  children,
  actorId,
}: {
  children: ReactNode;
  actorId?: string;
}) {
  const dispatch = (command: PreviewCommand) =>
    restaurantPreview.dispatch(
      command,
      actorId ? { actorId, responsibility: "cashier" } : undefined,
    );
  const shared = useRestaurantPreview();
  const state = shared.cashier;
  const current = {
    get current() {
      return restaurantPreview.getSnapshot().cashier;
    },
  };
  const bills = previewBills(shared);
  const tokens = previewCounterTokens(shared);
  const openVisits = shared.tables
    .filter((table) => table.visitId && table.bill !== "settling")
    .map((table) => previewBill(shared, table));
  const history = buildCashierHistory(
    bills,
    tokens,
    state.settlements,
    state.tokenResults,
    shared.orders,
  );
  function commit(next: PreviewState) {
    restaurantPreview.patchCashier(next, actorId);
  }
  function commitAction(next: PreviewState) {
    try {
      commit(next);
      return null;
    } catch (cause) {
      return cause instanceof Error
        ? cause.message
        : "Unable to save this preview action. Your work is preserved.";
    }
  }
  useIdleTimeout(
    state.session === "active" &&
      state.preferences.autoLockWhenIdle &&
      (!actorId || serviceAccess(shared.staff.find((member) => member.id === actorId)).cashier),
    cashierIdleTimeoutMs,
    () => {
      commit({ ...current.current, session: "locked" });
    },
  );
  return (
    <CashierPreviewContext.Provider
      value={{
        ...state,
        paymentDefaults: {
          ...emptyCashierPaymentDraft,
          method: state.preferences.rememberPaymentMethod ? state.lastPaymentMethod : "Cash",
        },
        bills,
        tokens,
        openVisits,
        history,
        savePreferences(preferences) {
          commit({ ...current.current, preferences });
        },
        setSession(session) {
          commit({ ...current.current, session });
        },
        startSettlement(id) {
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          const snapshot = restaurantPreview.getSnapshot();
          const table = snapshot.tables.find((entry) => `bill:${entry.visitId}` === id);
          if (!table?.visitId) return "Visit not found.";
          try {
            dispatch({ type: "handoff", visitId: table.visitId, at: Date.now() });
            const bill = previewBill(restaurantPreview.getSnapshot(), table);
            if (cashierBalance(bill) === 0)
              commit({
                ...current.current,
                settlements: { ...current.current.settlements, [id]: { status: "paid" } },
              });
          } catch (cause) {
            return cause instanceof Error ? cause.message : "Unable to start settlement.";
          }
          return null;
        },
        emptyVisitIds: [...openVisits, ...bills]
          .filter((visit) => !shared.orders.some((order) => order.visitId === visit.visit))
          .map((visit) => visit.id),
        emptyVisitIssue: (id) => emptyVisitClosureIssue(shared, id.replace(/^bill:/, "")),
        closeEmptyVisit(id) {
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          try {
            dispatch({
              type: "closeEmptyVisit",
              visitId: id.replace(/^bill:/, ""),
            });
            return null;
          } catch (cause) {
            return cause instanceof Error ? cause.message : "Unable to close this visit.";
          }
        },
        cancelBill(id) {
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          try {
            const table = shared.tables.find((entry) => `bill:${entry.visitId}` === id);
            if (!table) return "This table visit has ended.";
            dispatch({
              type: "cancelBill",
              visitId: table.visitId!,
              expectedStatus: "settling",
              expectedRevision: table.billRevision ?? 0,
            });
            return null;
          } catch (cause) {
            return cause instanceof Error ? cause.message : "Unable to reopen ordering.";
          }
        },
        tokenCount: tokens.filter(
          (token) =>
            !state.tokenCancellations[token.id] && state.tokenResults[token.id]?.status !== "sent",
        ).length,
        cancelToken(id, reason) {
          try {
            dispatch({ type: "cancelToken", tokenId: id, reason });
            return null;
          } catch (cause) {
            return cause instanceof Error
              ? cause.message
              : "Unable to cancel this token. Try again.";
          }
        },
        setTokenDraft(id, draft) {
          restaurantPreview.refresh();
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          if (current.current.tokenResults[id] || current.current.tokenCancellations[id])
            return "This token is locked. Review its latest items and payment status.";
          return commitAction({
            ...current.current,
            tokenDrafts: { ...current.current.tokenDrafts, [id]: draft },
          });
        },
        submitToken(id, draft, outcome) {
          restaurantPreview.refresh();
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          if (current.current.tokenCancellations[id])
            return "This token was canceled. Create a new request before taking payment.";
          const snapshot = restaurantPreview.getSnapshot();
          if (snapshot.orderingPaused)
            return "New food ordering is paused. Keep this unpaid token until ordering resumes.";
          const token = previewCounterTokens(snapshot).find((token) => token.id === id);
          if (!token) return "Token not found.";
          const next = completeToken(token, draft, current.current.tokenResults[id], outcome);
          if (next.error) return next.error;
          if (!next.result) return "Unable to record token.";
          const nextState = {
            ...current.current,
            tokenDrafts: { ...current.current.tokenDrafts, [id]: draft },
            tokenResults: { ...current.current.tokenResults, [id]: next.result },
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          };
          return commitAction(
            next.result.status === "sent"
              ? withReceivedPayment(nextState, `PREVIEW-PAY-${id}`, draft.payment.method)
              : nextState,
          );
        },
        resolveToken(id, received) {
          restaurantPreview.refresh();
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          if (
            state.revisions[id] !== current.current.revisions[id] ||
            JSON.stringify(state.tokenResults[id]) !==
              JSON.stringify(current.current.tokenResults[id])
          )
            return "This payment changed. Review the latest token before confirming its outcome.";
          const result = current.current.tokenResults[id];
          if (result?.status !== "pending")
            return "This token's payment status changed. Review its latest outcome before continuing.";
          const tokenResults = { ...current.current.tokenResults };
          if (received) tokenResults[id] = { ...result, status: "sent" };
          else delete tokenResults[id];
          const tokenDrafts = { ...current.current.tokenDrafts };
          const draft = tokenDrafts[id];
          if (!received && draft)
            tokenDrafts[id] = {
              ...draft,
              payment: { ...draft.payment, amountVerified: false, receiptVerified: false },
            };
          const nextState = {
            ...current.current,
            tokenResults,
            tokenDrafts,
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          };
          const method = tokenDrafts[id]?.payment.method ?? "Cash";
          return commitAction(
            received ? withReceivedPayment(nextState, `PREVIEW-PAY-${id}`, method) : nextState,
          );
        },
        billCount: bills.filter((bill) => state.settlements[bill.id]?.status !== "closed").length,
        setDraft(id, draft) {
          restaurantPreview.refresh();
          if (
            current.current.session !== "active" ||
            (current.current.settlements[id]?.status ?? "unpaid") !== "unpaid"
          )
            return;
          commit({ ...current.current, drafts: { ...current.current.drafts, [id]: draft } });
        },
        recordPayment(id, outcome, expected) {
          restaurantPreview.refresh();
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          const bill = previewBills(restaurantPreview.getSnapshot()).find((row) => row.id === id);
          if (!bill) return "This bill is no longer available.";
          const result = settleCashierPreview(
            bill,
            current.current.settlements[id] ?? { status: "unpaid" },
            current.current.drafts[id] ?? {
              ...emptyCashierPaymentDraft,
              method: current.current.preferences.rememberPaymentMethod
                ? current.current.lastPaymentMethod
                : "Cash",
            },
            outcome,
            expected,
          );
          if (!result.ok) return result.message;
          const nextState = {
            ...current.current,
            settlements: { ...current.current.settlements, [id]: result.settlement },
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          };
          return commitAction(
            result.settlement.status === "paid" && result.settlement.payment
              ? withReceivedPayment(
                  nextState,
                  result.settlement.payment.id,
                  result.settlement.payment.method,
                )
              : nextState,
          );
        },
        resolvePending(id, received) {
          restaurantPreview.refresh();
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          if (
            state.revisions[id] !== current.current.revisions[id] ||
            JSON.stringify(state.settlements[id]) !==
              JSON.stringify(current.current.settlements[id])
          )
            return "This payment changed. Review its latest recorded details before confirming the outcome.";
          const settlement = current.current.settlements[id];
          if (settlement?.status !== "pending")
            return "This payment is no longer pending. Review its latest status.";
          const nextState: PreviewState = {
            ...current.current,
            settlements: {
              ...current.current.settlements,
              [id]: received ? { ...settlement, status: "paid" } : { status: "unpaid" },
            },
            drafts: received
              ? current.current.drafts
              : {
                  ...current.current.drafts,
                  [id]: {
                    ...(current.current.drafts[id] ?? emptyCashierPaymentDraft),
                    receiptVerified: false,
                    amountVerified: false,
                  },
                },
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          };
          return commitAction(
            received && settlement.payment
              ? withReceivedPayment(nextState, settlement.payment.id, settlement.payment.method)
              : nextState,
          );
        },
        closeVisit(id) {
          restaurantPreview.refresh();
          if (current.current.session !== "active")
            return "Unlock the preview station to continue.";
          const settlement = current.current.settlements[id];
          if (settlement?.status === "closed") return null;
          if (!settlement || settlement.status !== "paid")
            return "Record full payment before closing the visit.";
          return commitAction({
            ...current.current,
            settlements: { ...current.current.settlements, [id]: closeCashierPreview(settlement) },
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          });
        },
        reset() {
          dispatch({ type: "reset" });
        },
      }}
    >
      {children}
    </CashierPreviewContext.Provider>
  );
}

export function useCashierPreview() {
  const context = useContext(CashierPreviewContext);
  if (!context) throw new Error("Cashier preview requires CashierPreviewProvider");
  return context;
}
