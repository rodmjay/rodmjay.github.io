import { dict } from "@/lib/site.mjs";
import { newsMeta } from "@/rvp/news/Layout";
import { Account } from "@/rvp/account/Account";

const s = dict("es").rvpAccount as Record<string, string>;
export const generateMetadata = () => newsMeta({ lang: "es", title: s.accountTitle, description: s.signinLine, path: "/es/account/", alt: "/account/" });
export default function Page() {
  return <main id="main" className="ds-container ds-stack rvpn-page rvp-page"><Account lang="es" s={s} termsHref="/es/terms/" /></main>;
}
