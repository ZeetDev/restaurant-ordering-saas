import { cashierCounterTokens } from "./cashier-dashboard";

// Explicit visual fixtures; never authoritative availability or payment state.
export const cashierTokenFixtures = cashierCounterTokens.map((token) => ({
  ...token,
  unavailable: token.id === "A105" ? ["Paneer tikka"] : [],
}));
export const counterPreviewOutcomes = ["recorded", "pending", "failed"] as const;
