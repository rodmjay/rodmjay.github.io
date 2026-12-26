// White papers (Rod 12/23: "It should look almost like a journal"): a table of contents at /white-papers/ and one
// article landing per paper. The PDF is never a static file: PaperForm asks the whitepaper-request function for a
// signed 24-hour link from a private bucket. The paper text lives in i18n (papers.list), EN and es-419.
import Link from "next/link";
import { dict, HTML_LANG, PAPERS_LIVE } from "@/lib/site.mjs";
import { meta } from "@/lib/meta";
import { PaperForm } from "./PaperForm";

type Lang = "en" | "es";
type Paper = { slug: string; title: string; date: string; version: string; standfirst: string; abstract: string; contents: string[]; figure?: { src: string; width: number; height: number; alt: string; caption: string } };
const BASE = { en: "/white-papers/", es: "/es/white-papers/" } as const;
const other = (l: Lang): Lang => (l === "en" ? "es" : "en");
export const paperUrl = (lang: Lang, slug: string) => `${BASE[lang]}${slug}/`;
export const paperSlugs = (): string[] => dict("en").papers.list.map((p: Paper) => p.slug);
const find = (lang: Lang, slug: string): Paper => dict(lang).papers.list.find((p: Paper) => p.slug === slug);
const day = (lang: Lang, d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(HTML_LANG[lang], { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

// Designer 12/23: one byline line, the version shown once.
function Byline({ lang, p }: { lang: Lang; p: Paper }) {
  const w = dict(lang).papers;
  return <p className="ds-body-medium paper-byline">{w.by} · <time dateTime={p.date}>{day(lang, p.date)}</time> · {w.version.replace("{v}", p.version)}</p>;
}

export function papersMeta(lang: Lang) {
  const w = dict(lang).papers;
  return meta({ lang, title: w.metaTitle, description: w.metaDescription, path: BASE[lang], alt: BASE[other(lang)] });
}

export function Papers({ lang }: { lang: Lang }) {
  const w = dict(lang).papers;
  return (
    <main id="main" className="col papers">
      <header className="paper-head">
        <h1 className="ds-display-small paper-title">{w.title}</h1>
        <p className="ds-body-large ds-variant">{w.lede}</p>
      </header>
      <ol className="paper-toc plain">
        {w.list.map((p: Paper) => (
          <li key={p.slug}>
            <p className="paper-kicker ds-label-large">{w.kind}</p>
            <h2 className="ds-headline-small paper-title"><Link href={paperUrl(lang, p.slug)}>{p.title}</Link></h2>
            <Byline lang={lang} p={p} />
            <p className="ds-body-large paper-clamp">{p.abstract}</p>
            <p className="ds-body-large"><Link href={paperUrl(lang, p.slug)}>{w.read}</Link></p>
          </li>
        ))}
      </ol>
    </main>
  );
}

export function paperMeta(lang: Lang, slug: string) {
  const p = find(lang, slug);
  return meta({ lang, title: p.title, description: p.standfirst, path: paperUrl(lang, slug), alt: paperUrl(other(lang), slug), type: "article", published: p.date });
}

export function PaperPage({ lang, slug }: { lang: Lang; slug: string }) {
  const d = dict(lang), w = d.papers, p = find(lang, slug);
  const cite = `Johnson, R. (${p.date.slice(0, 4)}). ${p.title} (${w.kind}, ${w.version.replace("{v}", p.version)}). https://rodmjay.com${paperUrl(lang, slug)}`;
  const privacyHref = lang === "en" ? "/privacy/" : "/privacy/es/";
  return (
    <main id="main" className="col papers">
      <p className="ds-body-medium"><Link href={BASE[lang]}>{w.back}</Link></p>
      <article className="paper">
        <header className="paper-head">
          <p className="paper-kicker ds-label-large">{w.kind}</p>
          <h1 className="ds-display-small paper-title">{p.title}</h1>
          <p className="ds-title-large ds-variant paper-standfirst">{p.standfirst}</p>
          <Byline lang={lang} p={p} />
        </header>
        <section aria-labelledby="abstract">
          <h2 className="ds-label-large paper-rule" id="abstract">{w.abstract}</h2>
          <p className="ds-body-large">{p.abstract}</p>
        </section>
        {p.figure && (
          <figure className="paper-figure">
            <a href={p.figure.src}><img src={p.figure.src} width={p.figure.width} height={p.figure.height} alt={p.figure.alt} loading="lazy" decoding="async" /></a>
            <figcaption className="ds-body-medium ds-variant">{p.figure.caption}</figcaption>
          </figure>
        )}
        <section aria-labelledby="contents">
          <h2 className="ds-label-large paper-rule" id="contents">{w.contents}</h2>
          <ol className="paper-contents ds-body-large">
            {p.contents.map((c, i) => <li key={c}><span className="paper-n">{i + 1}</span>{c}</li>)}
            <li><span className="paper-n" />{w.glossary}</li>
          </ol>
          <p className="ds-body-large paper-evidence">{w.evidence}</p>
        </section>
        <section aria-labelledby="cite">
          <h2 className="ds-label-large paper-rule" id="cite">{w.cite}</h2>
          <p className="ds-body-medium paper-cite">{cite}</p>
        </section>
      </article>
      <section id="download" aria-labelledby="download-h">
        <h2 className="ds-label-large paper-rule" id="download-h">{w.form.heading}</h2>
        {PAPERS_LIVE && <p className="ds-body-large">{w.form.lede}</p>}
        {PAPERS_LIVE ? <PaperForm lang={HTML_LANG[lang]} paper={slug} privacyHref={privacyHref} t={w.form} />
          : <div className="rbox ds-card outlined"><p className="ds-body-large">{w.form.soon}</p></div>}
      </section>
    </main>
  );
}
