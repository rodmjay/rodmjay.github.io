import { dict } from "@/lib/site.mjs";
import { newsMeta } from "@/rvp/news/Layout";
import { Terms } from "@/rvp/account/Terms";

const t = dict("en").rvpTerms as Parameters<typeof Terms>[0]["t"];
export const generateMetadata = () => newsMeta({ lang: "en", title: t.title, description: t.sections[1].p[0], path: "/terms/", alt: "/es/terms/" });
export default function Page() { return <Terms lang="en" t={t} />; }
