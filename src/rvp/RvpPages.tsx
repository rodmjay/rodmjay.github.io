// The RVP test's pages on rvp.squared.pro (docs/adr/0007), one component each, so the app/ route files stay a few lines.
// Compiled only in the RVP site build (.site.tsx routes); noindex like the rest of that host.
import Link from "next/link";
import { notFound } from "next/navigation";
import { dict } from "@/lib/site.mjs";
import { newsMeta } from "./news/Layout";
import { ARCHETYPES, archetypeBySlug, facetName, rvpUrl, type Lang } from "./data";
import { RvpTake } from "./RvpTake";
import { RvpResult } from "./RvpResult";
import { ArchetypeDetails } from "./Details";
import { SaveCard } from "@/rvp/account/slots";
import { ACCOUNTS } from "./account/flag";

const other = (lang: Lang): Lang => (lang === "en" ? "es" : "en");
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const strings = (lang: Lang) => dict(lang).rvp as Record<string, string>;
const facets = (lang: Lang, key: string) => key.split("-").map((f) => facetName(lang, f)).join(" · ");

export const rvpMeta = (lang: Lang, page: "" | "take" | "result") => {
  const s = strings(lang);
  return newsMeta({ lang, title: s.metaTitle, description: s.metaDescription, path: rvpUrl(lang, page), alt: rvpUrl(other(lang), page) });
};
export const archetypeMeta = (lang: Lang, slug: string) => {
  const a = archetypeBySlug(slug), s = strings(lang);
  if (!a) return {};
  return newsMeta({ lang, title: a.name[lang], description: fill(s.archetypeMetaDescription, { name: a.name[lang], role: a.role[lang] }),
    path: rvpUrl(lang, slug), alt: rvpUrl(other(lang), slug) });
};

const RESOURCES = ["Physical", "Intellectual", "Social"];
const valuesProcess = (lang: Lang, key: string) => key.split("-").slice(1).map((f) => facetName(lang, f)).join(" · ");

export function RvpIndex({ lang }: { lang: Lang }) {
  const s = strings(lang);
  return (
    <main id="main" className="ds-container rvpn-page rvp-page rvp-index">
      <h1 className="ds-headline-large">{s.title}</h1>
      <p className="ds-body-large">{s.lede}</p>
      <p className="ds-body-medium">{s.privacy}</p>
      <p className="ds-body-medium ds-variant">{s.notClinical}</p>
      <p><Link href={rvpUrl(lang, "take")} className="ds-btn">{s.start}</Link></p>
      <h2 className="ds-title-large">{s.allTitle}</h2>
      <p className="ds-body-large ds-variant">{s.dimensions}</p>
      {RESOURCES.map((r) => (
        <section key={r} className="rvp-group" aria-labelledby={`rvp-g-${r}`}>
          <h3 className="ds-title-medium" id={`rvp-g-${r}`}>{facetName(lang, `R.${r}`)}</h3>
          <ul className="ds-grid rvp-grid" role="list">
            {ARCHETYPES.filter((a) => a.key.startsWith(`R.${r}-`)).map((a) => (
              <li key={a.slug}>
                <Link href={rvpUrl(lang, a.slug)} className="ds-card outlined rvp-link">
                  <span className="ds-title-small">{a.name[lang]}</span>
                  <span className="ds-caption">{valuesProcess(lang, a.key)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

export function RvpTakePage({ lang }: { lang: Lang }) {
  const s = strings(lang);
  return (
    <main id="main" className="ds-container rvpn-page rvp-page">
      <p className="quote-link-row"><Link href={rvpUrl(lang, "")} className="ds-btn text">← {s.metaTitle}</Link></p>
      <h1 className="ds-headline-small">{s.title}</h1>
      <RvpTake lang={lang} s={s} />
      <p className="ds-body-small ds-variant">{s.privacy}</p>
    </main>
  );
}

export function RvpResultPage({ lang }: { lang: Lang }) {
  const s = strings(lang);
  return (
    <main id="main" className="ds-container rvpn-page rvp-page">
      <p className="quote-link-row"><Link href={rvpUrl(lang, "")} className="ds-btn text">← {s.metaTitle}</Link></p>
      <h1 className="ds-headline-small" tabIndex={-1}>{s.resultTitle}</h1>
      <RvpResult lang={lang} s={s}>
        {ACCOUNTS && SaveCard ? <SaveCard lang={lang} s={dict(lang).rvpAccount as Record<string, string>} accountHref={lang === "es" ? "/es/account/" : "/account/"} termsHref={lang === "es" ? "/es/terms/" : "/terms/"} /> : null}
      </RvpResult>
    </main>
  );
}

export function RvpArchetypePage({ lang, slug }: { lang: Lang; slug: string }) {
  const a = archetypeBySlug(slug), s = strings(lang);
  if (!a) notFound();
  return (
    <main id="main" className="ds-container rvpn-page rvp-page">
      <p className="quote-link-row"><Link href={rvpUrl(lang, "")} className="ds-btn text">← {s.allTitle}</Link></p>
      <p className="ds-overline">{facets(lang, a.key)}</p>
      <h1 className="ds-headline-large">{a.name[lang]}</h1>
      <p className="ds-body-large">{a.role[lang]}</p>
      <p className="ds-body-medium ds-variant">{a.examples[lang]}</p>
      <ArchetypeDetails lang={lang} s={s} a={a} you={false} />
      <p className="ds-body-medium ds-variant">{s.mapNotPrison} {s.notClinical}</p>
      <p><Link href={rvpUrl(lang, "take")} className="ds-btn filled">{s.takeIt}</Link></p>
    </main>
  );
}

export const archetypeParams = () => ARCHETYPES.map((a) => ({ slug: a.slug }));
