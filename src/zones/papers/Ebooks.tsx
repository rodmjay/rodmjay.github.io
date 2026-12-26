// Ebooks (Rod 12/24: "gather all the ebooks … a section on RodMJ where people can see some of my writings"): a list at
// /ebooks/. Each book is free to read and share whole; the files are static in public/ebooks/ (they never change
// between releases). The text lives in i18n (ebooks.list), EN and es-419.
import { dict } from "@/lib/site.mjs";
import { meta } from "@/lib/meta";

type Lang = "en" | "es";
type Book = { slug: string; title: string; subtitle: string; about: string; pages: Record<Lang, string> };
const BASE = { en: "/ebooks/", es: "/es/ebooks/" } as const;
const other = (l: Lang): Lang => (l === "en" ? "es" : "en");

export function ebooksMeta(lang: Lang) {
  const w = dict(lang).ebooks;
  return meta({ lang, title: w.metaTitle, description: w.metaDescription, path: BASE[lang], alt: BASE[other(lang)] });
}

export function Ebooks({ lang }: { lang: Lang }) {
  const w = dict(lang).ebooks;
  const L: Lang[] = [lang, other(lang)];
  return (
    <main id="main" className="col papers">
      <header className="paper-head">
        <h1 className="ds-display-small paper-title">{w.title}</h1>
        <p className="ds-body-large ds-variant">{w.lede}</p>
      </header>
      <ol className="paper-toc plain ebooks">
        {w.list.map((b: Book) => (
          <li key={b.slug}>
            <p className="paper-kicker ds-label-large">{w.kind}</p>
            <h2 className="ds-headline-small paper-title">{b.title}</h2>
            <p className="ds-title-medium ds-variant">{b.subtitle}</p>
            <p className="ds-body-large">{b.about}</p>
            {L.map((l) => (
              <p key={l} className="ds-body-medium ebook-dl" role="group" aria-label={`${w.langName[l]}, ${b.pages[l]}`}>
                <span className="ds-label-large">{w.langName[l]} · {b.pages[l]}</span>{" "}
                <a className="ds-btn tonal sm" href={`/ebooks/${b.slug}.${l}.pdf`} download>{w.pdf}<span className="sr-only"> ({w.langName[l]})</span></a>{" "}
                <a className="ds-btn text sm" href={`/ebooks/${b.slug}.${l}.epub`} download>{w.epub}<span className="sr-only"> ({w.langName[l]})</span></a>
              </p>
            ))}
            <p className="ds-body-medium ds-variant">{w.rights}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
