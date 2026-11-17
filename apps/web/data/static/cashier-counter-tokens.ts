// @ts-expect-error Native Node tests load TypeScript source directly.
import { cashierCounterTokens } from "./cashier-dashboard.ts";

// Explicit visual fixtures; never authoritative availability or payment state.
export const cashierTokenFixtures = cashierCounterTokens.map((token) => ({
  ...token,
  unavailable: token.id === "A105" ? ["Paneer tikka"] : [],
}));
