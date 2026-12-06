// Whether this build has the test's accounts (docs/adr/0007): RVP_ACCOUNTS=1, inlined at build. A plain module on purpose: a server
// component that imports a value from a "use client" file gets a client reference (always truthy), not the value.
export const ACCOUNTS = process.env.RVP_ACCOUNTS === "1";
