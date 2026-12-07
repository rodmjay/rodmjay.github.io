"use client";
// RVP System's own header (design/specs/rvp-news.md): the mark and wordmark, News, Systems, Take the test, a search box (Batch 31) and the EN/ES menu.
// It lives in the product's root layout and never re-mounts; every link is a Next <Link>. No Menu button: at phone
// width the links sit on a second row. Nothing from the personal site appears here.
import Link from "next/link";
import { usePathname } from "next/navigation";

type Lang = "en" | "es";
export type HeaderWords = Record<"name" | "home" | "label" | "news" | "systems" | "test" | "testShort" | "account" | "language" | "searchLabel" | "searchPlaceholder", string>;
const NAMES = { en: "English", es: "Español" } as const;
const HTML_LANG = { en: "en", es: "es-419" } as const;

export function Header({ lang, w, test, account, base: BASE }: { lang: Lang; w: HeaderWords; test: string | null; account?: string | null; base: Record<Lang, string> }) {
  const path = usePathname() || BASE[lang];
  const here = path.endsWith("/") ? path : `${path}/`;
  const systems = `${BASE[lang]}systems/`;
  // The same page in the other language: the pages share their slugs under each base.
  const onLang = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const to = e.target.value as Lang;
    try { localStorage.setItem("ds-lang", to); } catch {}
    location.assign(here.startsWith(BASE[lang]) ? BASE[to] + here.slice(BASE[lang].length) + location.search : BASE[to]);
  };
  return (
    <header className="rvpn-bar">
      <Link className="rvpn-brand" href={BASE[lang]} aria-label={w.home}><img src="/brand/mark.svg" alt="" width={32} height={32} />{w.name}</Link>
      <nav aria-label={w.label} className="rvpn-links">
        <Link href={BASE[lang]} aria-current={here === BASE[lang] ? "page" : undefined}>{w.news}</Link>
        <Link href={systems} aria-current={here.startsWith(systems) ? "page" : undefined}>{w.systems}</Link>
        {test && <Link href={test} aria-current={here.startsWith(test) ? "page" : undefined} aria-label={w.test}><span className="rvpn-full">{w.test}</span><span className="rvpn-short">{w.testShort}</span></Link>}
        {account && <Link href={account} aria-current={here === account ? "page" : undefined}>{w.account}</Link>}
      </nav>
      {/* Batch 31: a plain GET form to the systems page, which reads ?q= and finds systems and stories. */}
      <form className="rvpn-search" role="search" action={systems} method="get">
        <input type="search" name="q" aria-label={w.searchLabel} placeholder={w.searchPlaceholder} enterKeyHint="search" />
      </form>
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
