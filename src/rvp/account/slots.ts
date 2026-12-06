// The account pieces the always-built RVP pages use (docs/adr/0007). With RVP_ACCOUNTS off, next.config swaps this module for
// slots.off.ts (nulls), so no account code, and not the account function's address, reaches any chunk.
export { SaveCard } from "./SaveCard";
export { useMyScores } from "./mine";
export { Follow, useFollowed } from "./Follow";
