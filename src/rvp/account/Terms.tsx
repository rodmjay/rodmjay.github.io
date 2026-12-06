// /terms/ and /es/terms/ on rvp.squared.pro (docs/adr/0007): what the test is, what an account keeps, what it's used for and how to
// delete it. No person is named (Rod 12/5). The words are in i18n (rvpTerms) so Compliance reads exactly what ships.
import Link from "next/link";
import { rvpUrl, type Lang } from "../data";

type T = { title: string; updated: string; sections: { h: string; p: string[] }[] };

export function Terms({ lang, t }: { lang: Lang; t: T }) {
  return (
    <main id="main" className="ds-container ds-stack rvpn-page rvp-page">
      <h1 className="ds-headline-large">{t.title}</h1>
      <p className="ds-body-small ds-variant">{t.updated}</p>
      {t.sections.map((s) => (
        <section key={s.h} className="ds-stack">
          <h2 className="ds-title-large">{s.h}</h2>
          {s.p.map((p) => <p key={p} className="ds-body-large">{p}</p>)}
        </section>
      ))}
      <p><Link href={rvpUrl(lang, "")} className="ds-btn text">{lang === "es" ? "Ir al test" : "Go to the test"}</Link></p>
    </main>
  );
}
