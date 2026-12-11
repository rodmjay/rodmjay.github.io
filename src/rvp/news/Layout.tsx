// RVP System's own shell (design/specs/rvp-news.md; Rod 11/27: a product gets its own chrome): a root layout of its own
// per language (app/(rvps), app/(rvps-es)), so the personal site's header, nav and footer never render here. Shared
// with the site: the design system (brand `rvp`), the fonts and the head script. Built only in the RVP site build (RVP_SITE=1).
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { HTML_LANG, SITE, asset, dict } from "@/lib/site.mjs";
import { LANG_SRC } from "@/lib/langscript.mjs";
import { BASE as TEST } from "@/rvp/data";
import { ACCOUNTS } from "@/rvp/account/flag";
import { Header } from "./Header";
import { BASE, newsUrl, type Lang } from "./data";
import type { NewsWords } from "./words";

// The pages and the test name this host. The privacy link stays on rodmjay.com until rvp.squared.pro has its own terms (ADR 0007).
const ORIGIN = "https://rvp.squared.pro", HOME = SITE;

const FONTS = ["/ds/fonts/inter/inter-latin-wght-normal.woff2", "/ds/fonts/space-grotesk/space-grotesk-latin-wght-normal.woff2"];
export const words = (lang: Lang) => dict(lang).rvpNews;
/** What the browser pages are handed (words.ts). */
export const newsWords = (lang: Lang): NewsWords => ({ ...dict(lang).rvpNews, notFound: dict(lang).notFound });

/** A page's <head>: "{Page} · RVP System". Every page is noindex until the reviews pass and Rod says yes. */
export function newsMeta(m: { lang: Lang; title: string; description: string; path: string; alt: string }): Metadata {
  const name = words(m.lang).name, title = `${m.title} · ${name}`, other = m.lang === "en" ? "es" : "en";
  return {
    metadataBase: new URL(ORIGIN),
    title: { absolute: title },
    description: m.description,
    robots: { index: false },
    alternates: { canonical: `${ORIGIN}${m.path}`, types: { "application/rss+xml": [{ url: `${ORIGIN}${BASE[m.lang]}feed.xml`, title: `${name} (RSS)` }] }, languages: { [HTML_LANG[m.lang]]: `${ORIGIN}${m.path}`, [HTML_LANG[other]]: `${ORIGIN}${m.alt}`, "x-default": `${ORIGIN}${m.lang === "en" ? m.path : m.alt}` } },
    openGraph: { siteName: name, title, description: m.description, type: "website", url: `${ORIGIN}${m.path}`, locale: m.lang === "en" ? "en_US" : "es_419",
      images: [{ url: `${ORIGIN}/brand/og${m.lang === "en" ? "" : "-es"}.png`, width: 1200, height: 630, alt: name }] },
    twitter: { card: "summary_large_image" },
    icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/brand/mark.svg", type: "image/svg+xml" }], apple: "/brand/apple-touch-icon.png" },
  };
}

export function NewsLayout({ lang, children }: { lang: Lang; children: ReactNode }) {
  const d = dict(lang), w = words(lang);
  return (
    <html lang={HTML_LANG[lang]} translate="no" className="notranslate" data-brand="rvp">
      <head>
        <script src={LANG_SRC} />
        <meta name="google" content="notranslate" />
        {FONTS.map((f) => <link key={f} rel="preload" href={f} as="font" type="font/woff2" crossOrigin="anonymous" />)}
        <link rel="stylesheet" href="/ds/fonts.css" />
        <link rel="stylesheet" href={asset("ds/rvp.css")} />
        <link rel="stylesheet" href={asset("rvpn.css")} />
        {ACCOUNTS ? <link rel="stylesheet" href={asset("rvp-account.css")} /> : null}
      </head>
      <body className="ds rvpn">
        <a className="rvpn-skip" href="#main">{d.nav.skip}</a>
        <Header lang={lang} base={BASE} test={TEST[lang]} account={ACCOUNTS ? `${BASE[lang]}account/` : null}
          w={{ name: w.name, home: w.home, label: w.label, news: w.news, systems: w.systems, test: w.test, testShort: w.testShort, account: w.account, language: d.nav.language, searchLabel: w.searchLabel, searchPlaceholder: w.searchPlaceholder }} />
        {children}
        <footer className="rvpn-foot">
          <p className="ds-title-small">{w.name}</p>
          <p className="ds-body-medium"><a href={`${BASE[lang]}feed.xml`}>{w.feed}</a></p>
          <p className="ds-body-medium"><a href={ACCOUNTS ? `${BASE[lang]}terms/` : `${HOME}${lang === "en" ? "/privacy/" : "/privacy/es/"}`}>{ACCOUNTS ? d.rvpTerms.title : w.privacy}</a></p>
        </footer>
      </body>
    </html>
  );
}

// A system has no built page of its own (one page serves them all), so its tab title is set in the browser (Pages.tsx).
export const homeMeta = (lang: Lang) => newsMeta({ lang, title: words(lang).news, description: words(lang).newsLede, path: newsUrl(lang), alt: newsUrl(lang === "en" ? "es" : "en") });
export const indexMeta = (lang: Lang) => newsMeta({ lang, title: words(lang).systems, description: words(lang).systemsDescription, path: newsUrl(lang, "systems"), alt: newsUrl(lang === "en" ? "es" : "en", "systems") });
export const storyMeta = (lang: Lang) => newsMeta({ lang, title: words(lang).story, description: words(lang).storyDescription, path: newsUrl(lang, "story"), alt: newsUrl(lang === "en" ? "es" : "en", "story") });
