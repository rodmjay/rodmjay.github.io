// Whether this build has the test's accounts (docs/adr/0007): RVP_ACCOUNTS=1, inlined at build. A plain module on purpose: a server
// component that imports a value from a "use client" file gets a client reference (always truthy), not the value.
export const ACCOUNTS = process.env.RVP_ACCOUNTS === "1";
// Whether a new account can get its email (Batch 27): off until Rod's steps are done (sign-up email key, 0015 apply); the
// sign-in and save cards say so plainly instead of failing silently. Repo variable RVP_SIGNUP=1 turns it on.
export const SIGNUP = process.env.RVP_SIGNUP === "1";
