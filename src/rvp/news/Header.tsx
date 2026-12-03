"use client";
// RVP System's own header (design/specs/rvp-news.md): the wordmark, News, Systems, Take the test and the EN/ES menu.
// It lives in the product's root layout and never re-mounts; every link is a Next <Link>. No Menu button: at phone
// width the links sit on a second row. Nothing from the personal site appears here.
import Link from "next/link";
import { usePathname } from "next/navigation";

type Lang = "en" | "es";
export type HeaderWords = Record<"name" | "home" | "label" | "news" | "systems" | "test" | "language", string>;
const NAMES = { en: "English", es: "Español" } as const;
const HTML_LANG = { en: "en", es: "es-419" } as const;
const BASE = { en: "/rvp/", es: "/es/rvp/" } as const;

export function Header({ lang, w, test }: { lang: Lang; w: HeaderWords; test: string | null }) {
  const path = usePathname() || BASE[lang];
  const here = path.endsWith("/") ? path : `${path}/`;
  const systems = `${BASE[lang]}systems/`;
  // The same page in the other language: the pages share their slugs under /es/rvp/.
  const onLang = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const to = e.target.value as Lang;
    try { localStorage.setItem("ds-lang", to); } catch {}
    location.assign(here.startsWith(BASE[lang]) ? BASE[to] + here.slice(BASE[lang].length) : BASE[to]);
  };
  return (
    <header className="rvpn-bar">
      <Link className="rvpn-brand" href={BASE[lang]} aria-label={w.home}>{w.name}</Link>
      <nav aria-label={w.label} className="rvpn-links">
        <Link href={BASE[lang]} aria-current={here === BASE[lang] ? "page" : undefined}>{w.news}</Link>
        <Link href={systems} aria-current={here.startsWith(systems) ? "page" : undefined}>{w.systems}</Link>
        {test && <Link href={test}>{w.test}</Link>}
      </nav>
      <span className="ds-lang rvpn-lang">
        <label>
          <span className="ds-lang-label">{w.language}</span>
          <select aria-label={w.language} value={lang} onChange={onLang}>
            {(["en", "es"] as const).map((l) => <option key={l} value={l} lang={HTML_LANG[l]}>{NAMES[l]}</option>)}
          </select>
        </label>
      </span>
    </header>
  );
}
