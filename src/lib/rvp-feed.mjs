// Where RVP System's pages read their data, in the browser (docs/adr/0006): the rvp-feed Edge Function on the RPV
// classifier's Supabase project. It needs no key and answers only what the database marks published. One place, read
// by next.config.mjs (the address the pages fetch) and by the scripts that write each host's Content-Security-Policy.
export const RVP_FEED = process.env.NEXT_PUBLIC_RVP_FEED || "https://niudzdpnshlcmuxsxmah.supabase.co/functions/v1/rvp-feed";
// The test's account function (docs/adr/0007), same project. Only an RVP site build with RVP_ACCOUNTS=1 calls it or names it in its CSP.
export const RVP_ACCOUNT_API = "https://niudzdpnshlcmuxsxmah.supabase.co/functions/v1/rvp-account";
