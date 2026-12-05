// The RVP site build's 404 (out/404.html, served for any missing path on rvp.squared.pro): both languages, in the
// product's own look, outside the two root layouts. A .site.tsx file: compiled only where RVP_SITE=1 (next.config.mjs).
import type { Metadata } from "next";
import { dict, asset } from "@/lib/site.mjs";
import { Old } from "@/rvp/news/Old";

export const metadata: Metadata = { title: `${dict("en").notFound.title} · ${dict("en").rvpNews.name}`, robots: { index: false } };

export default function NotFound() {
  const nf = (l: "en" | "es") => dict(l).notFound;
  return (
    <html lang="en" translate="no" className="notranslate" data-brand="rod">
      <head>
        <meta name="google" content="notranslate" />
        <link rel="stylesheet" href="/ds/fonts.css" />
        <link rel="stylesheet" href={asset("ds/design-system.css")} />
        <link rel="stylesheet" href={asset("rvpn.css")} />
      </head>
      <body className="ds rvpn">
        <Old />
        <main id="main" className="ds-container ds-stack rvpn-page">
          <section lang="en" className="ds-stack"><h1 className="ds-headline-medium">{nf("en").title}</h1><p className="ds-body-large">{nf("en").body}</p><p><a className="ds-btn" href="/">{nf("en").cta}</a></p></section>
          <section lang="es-419" className="ds-stack"><h1 className="ds-headline-medium">{nf("es").title}</h1><p className="ds-body-large">{nf("es").body}</p><p><a className="ds-btn tonal" href="/es/">{nf("es").cta}</a></p></section>
        </main>
      </body>
    </html>
  );
}
