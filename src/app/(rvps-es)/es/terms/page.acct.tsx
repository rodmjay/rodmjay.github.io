import { dict } from "@/lib/site.mjs";
import { newsMeta } from "@/rvp/news/Layout";
import { Terms } from "@/rvp/account/Terms";

const t = dict("es").rvpTerms as Parameters<typeof Terms>[0]["t"];
export const generateMetadata = () => newsMeta({ lang: "es", title: t.title, description: t.sections[1].p[0], path: "/es/terms/", alt: "/terms/" });
export default function Page() { return <Terms lang="es" t={t} />; }
