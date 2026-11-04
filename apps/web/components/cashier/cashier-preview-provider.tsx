"use client";

import { createContext, type ReactNode, useContext, useRef, useState } from "react";

import {
  type CashierBillSettlement,
  type CashierPaymentDraft,
  closeCashierPreview,
  emptyCashierPaymentDraft,
  settleCashierPreview,
} from "@/lib/cashier-bills";
import { completeToken, type TokenDraft, type TokenResult } from "@/lib/cashier-counter-tokens";

import { cashierRequestedBills } from "@/data/static/cashier-bill-requests";
import { cashierTokenFixtures } from "@/data/static/cashier-counter-tokens";

type PreviewState = {
  tokenDrafts: Record<string, TokenDraft>;
  tokenResults: Record<string, TokenResult>;
  settlements: Record<string, CashierBillSettlement>;
  drafts: Record<string, CashierPaymentDraft>;
  revisions: Record<string, number>;
};
const initialState: PreviewState = {
  settlements: {},
  drafts: {},
  revisions: {},
  tokenDrafts: {},
  tokenResults: {},
};
type CashierPreview = PreviewState & {
  tokenCount: number;
  setTokenDraft: (id: string, draft: TokenDraft) => void;
  submitToken: (
    id: string,
    draft: TokenDraft,
    outcome: "recorded" | "pending" | "failed",
  ) => string | null;
  resolveToken: (id: string, received: boolean) => void;
  billCount: number;
  setDraft: (id: string, draft: CashierPaymentDraft) => void;
  recordPayment: (
    id: string,
    outcome: "recorded" | "pending" | "failed",
    expected: number,
  ) => string | null;
  resolvePending: (id: string, received: boolean) => void;
  closeVisit: (id: string) => void;
  reset: () => void;
};
const CashierPreviewContext = createContext<CashierPreview | null>(null);

export function CashierPreviewProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PreviewState>(initialState);
  const current = useRef(state);
  function commit(next: PreviewState) {
    current.current = next;
    setState(next);
  }
  return (
    <CashierPreviewContext.Provider
      value={{
        ...state,
        tokenCount: cashierTokenFixtures.filter(
          (token) => state.tokenResults[token.id]?.status !== "sent",
        ).length,
        setTokenDraft(id, draft) {
          commit({
            ...current.current,
            tokenDrafts: { ...current.current.tokenDrafts, [id]: draft },
          });
        },
        submitToken(id, draft, outcome) {
          const token = cashierTokenFixtures.find((token) => token.id === id);
          if (!token) return "Token not found.";
          const next = completeToken(token, draft, current.current.tokenResults[id], outcome);
          if (next.error) return next.error;
          if (!next.result) return "Unable to record token.";
          commit({
            ...current.current,
            tokenDrafts: { ...current.current.tokenDrafts, [id]: draft },
            tokenResults: { ...current.current.tokenResults, [id]: next.result },
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          });
          return null;
        },
        resolveToken(id, received) {
          const result = current.current.tokenResults[id];
          if (result?.status !== "pending") return;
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
          commit({
            ...current.current,
            tokenResults,
            tokenDrafts,
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          });
        },
        billCount: cashierRequestedBills.filter(
          (bill) => state.settlements[bill.id]?.status !== "closed",
        ).length,
        setDraft(id, draft) {
          commit({ ...current.current, drafts: { ...current.current.drafts, [id]: draft } });
        },
        recordPayment(id, outcome, expected) {
          const bill = cashierRequestedBills.find((row) => row.id === id);
          if (!bill) return "This bill is no longer available.";
          const result = settleCashierPreview(
            bill,
            current.current.settlements[id] ?? { status: "unpaid" },
            current.current.drafts[id] ?? emptyCashierPaymentDraft,
            outcome,
            expected,
          );
          if (!result.ok) return result.message;
          commit({
            ...current.current,
            settlements: { ...current.current.settlements, [id]: result.settlement },
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          });
          return null;
        },
        resolvePending(id, received) {
          const settlement = current.current.settlements[id];
          if (settlement?.status !== "pending") return;
          commit({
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
          });
        },
        closeVisit(id) {
          const settlement = current.current.settlements[id];
          if (!settlement || settlement.status !== "paid") return;
          commit({
            ...current.current,
            settlements: { ...current.current.settlements, [id]: closeCashierPreview(settlement) },
            revisions: {
              ...current.current.revisions,
              [id]: (current.current.revisions[id] ?? 0) + 1,
            },
          });
        },
        reset() {
          commit(initialState);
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
