import { dict } from "@/lib/site.mjs";
import { newsMeta } from "@/rvp/news/Layout";
import { Account } from "@/rvp/account/Account";

const s = dict("en").rvpAccount as Record<string, string>;
export const generateMetadata = () => newsMeta({ lang: "en", title: s.accountTitle, description: s.signinLine, path: "/account/", alt: "/es/account/" });
export default function Page() {
  return <main id="main" className="ds-container ds-stack rvpn-page rvp-page"><Account lang="en" s={s} termsHref="/terms/" /></main>;
}
