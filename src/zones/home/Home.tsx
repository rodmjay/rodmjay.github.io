// The home page (design/specs/rodmjay-home.md, Rod 11/27: "just core of me and then list of my projects"): the cover and
// avatar, a short intro with Resume and Contact, and the projects, each a card linking out to a product with its own
// chrome. Contact moved to /about/#contact. No script needed.
// Same markup and copy as src/page.html on Pages; the copy is i18n/{en,es}.json.
import Link from "next/link";
import { LivingHero } from "@/components/living-hero/LivingHero";
import { checkDescriptor } from "@/components/living-hero/descriptor";
import homeHero from "@/components/living-hero/home.json";
import { dict, SITE, asset, HTML_LANG } from "@/lib/site.mjs";
import { meta } from "@/lib/meta";
// The living hero (docs/adr/0004): built where LIVING_HERO=1 (staging and checks; production once the privacy page lists
// the "motion" key, Security passes the code and Designer the motion). The descriptor is checked at build here.
const LIVING_HERO = process.env.LIVING_HERO === "1";
const HERO = checkDescriptor(homeHero);

type Lang = "en" | "es";

export function homeMeta(lang: Lang) {
  const d = dict(lang);
  const m = meta({ lang, title: d.meta.title, absoluteTitle: true, description: d.meta.description, path: lang === "en" ? "/" : "/es/",
    image: lang === "en" ? "/og.png" : "/es/og.png", imageAlt: `${d.hero.name}, ${d.hero.title}`,
    alt: lang === "en" ? "/es/" : "/", type: "profile", ogLocale: d.meta.ogLocale });
  m.alternates!.canonical = lang === "en" ? `${SITE}/` : `${SITE}/es/`;
  return m;
}

// The product marks in their own tiles (Designer 11/27): each product keeps its brand; the cards stay neutral.
const mark = (light: string, dark: string) => (
  <picture><source media="(prefers-color-scheme: dark)" srcSet={dark} /><img src={light} width={48} height={48} alt="" /></picture>
);

export function Home({ lang }: { lang: Lang }) {
  const d = dict(lang);
  const h = d.home;
  const home = lang === "en" ? "/" : "/es/";
  const about = `${home}about/`;
  // Live projects only, in Designer's order (a project behind an off flag is left out, never "coming soon").
  const projects = [
    { key: "supswipe", href: "https://supswipe.com", external: true, mark: <span className="home-mark"><img src="/img/marks/supswipe.svg" width={48} height={48} alt="" /></span> },
    { key: "should", href: lang === "en" ? "/should/" : "/should/?lang=es", external: true, mark: <span className="home-mark"><img src="/img/marks/should.svg" width={48} height={48} alt="" /></span> },
    // Opus Lotus (was Cadenza), the classical MIDI player (Rod 12/24), live on its own host.
    { key: "opuslotus", href: "https://opuslotus.com", external: true, mark: <span className="home-mark"><img src="/img/marks/opus-lotus.svg" width={48} height={48} alt="" /></span> },
    // Folio, the sacred-text reader (Rod 12/24), live on its own domain.
    { key: "folio", href: "https://vesper.garden", external: true, mark: <span className="home-mark"><img src="/img/marks/folio.svg" width={48} height={48} alt="" /></span> },
    // Bamboo Village, a small merge game (Rod 12/25), live on its own host; its app icon, copied in (not hotlinked).
    { key: "bamboovillage", href: "https://bamboovillage.app", external: true, mark: <span className="home-mark"><img src="/img/marks/bamboo-village.png" width={48} height={48} alt="" /></span> },
    // RVP System (Rod 12/5), live on its own host.
    { key: "rvp", href: "https://rvp.squared.pro/", external: true, mark: <span className="home-mark"><img src="/img/marks/rvp.svg" width={48} height={48} alt="" /></span> },
    // Coming soon, off-site (Rod 11/27 via EA; Business Executive cleared the URLs). No sign-up, no pricing, no availability claim.
    { key: "agencypro", href: "https://agency.squared.pro", external: true, mark: <span className="home-mark"><img src="/img/agencypro-icon.svg" width={48} height={48} alt="" /></span> },
    { key: "privacy", href: "https://privacy.squared.pro", external: true, mark: <span className="home-mark"><img src="/img/privacy-icon.svg" width={48} height={48} alt="" /></span> },
    { key: "blog", href: `${home}blog/`, mark: <span className="home-tile"><img src="/favicon.svg" width={48} height={48} alt="" /></span> },
  ].filter(Boolean).map((x) => ({ ...(x as { key: "supswipe" | "should" | "opuslotus" | "folio" | "bamboovillage" | "rvp" | "agencypro" | "privacy" | "blog"; href: string; external?: boolean; mark: React.ReactNode }), ...h.projects[(x as { key: string }).key] }));
  return (
    <>
      {/* The stage (Rod 11/27; design/specs/rodmjay-home.md): the cover, the avatar straddling its bottom edge, and the name
          and title across it. A scrim appears behind the text only where the measured picture needs one (hero-legibility.css).
          The h1 is inside <main>, so the stage is too. */}
      <link rel="stylesheet" href={asset("hero-legibility.css")} precedence="default" />
      <main id="main" className="home-page">
        <div className="stage">
          <div className="cover">
            <picture>
              <source media="(max-width: 599px)" type="image/avif" srcSet="/img/cover-m-750.avif 750w, /img/cover-m-1125.avif 1125w" sizes="100vw" />
              <source media="(max-width: 599px)" type="image/webp" srcSet="/img/cover-m-750.webp 750w, /img/cover-m-1125.webp 1125w" sizes="100vw" />
              <source type="image/avif" srcSet="/img/cover-1280.avif 1280w, /img/cover-1920.avif 1920w, /img/cover-2560.avif 2560w" sizes="100vw" />
              <img src="/img/cover-1920.webp" srcSet="/img/cover-1280.webp 1280w, /img/cover-1920.webp 1920w, /img/cover-2560.webp 2560w" sizes="100vw"
                width={3168} height={1344} alt="" fetchPriority="high" loading="eager" decoding="async" />
            </picture>
            {LIVING_HERO && <LivingHero descriptor={HERO} />}
          </div>
          <div className="stage-id col home">
            <img className="hero-photo" src="/img/rod-256.webp" srcSet="/img/rod-256.webp 256w, /img/rod-384.webp 384w" sizes="(min-width: 400px) 128px, 96px"
              width={128} height={128} alt={d.hero.photoAlt} fetchPriority="high" decoding="async" />
            <div className="stage-text">
              <h1 className="ds-headline-medium" id="hero-name">{d.hero.name}</h1>
              <p className="ds-title-large hero-title">{d.hero.title}</p>
            </div>
          </div>
        </div>
        <div className="col home">
        <section className="hero" aria-labelledby="hero-name">
          <p className="ds-body-large hero-lede">{d.hero.lede}</p>
          <div className="hero-actions">
            <Link className="ds-btn" href={`${about}#resume`}>{h.resume}</Link>
            <Link className="ds-btn outlined" href={`${about}#contact`}>{h.contact}</Link>
            <Link className="ds-btn outlined" href={`${home}white-papers/`}>{d.papers.nav}</Link>
          </div>
        </section>
        {/* White papers (Rod 12/23): below Resume and Contact, the projects' card pattern, each card links to its paper page. */}
        <section id="papers" aria-labelledby="papers-h">
          <h2 className="ds-title-large" id="papers-h">{d.papers.title}</h2>
          <ul role="list" className="home-projects home-papers">
            {d.papers.list.map((p: { slug: string; title: string; date: string; standfirst: string }) => (
              <li key={p.slug} className="ds-card outlined home-project">
                <span className="home-project-text">
                  <Link className="ds-title-medium home-project-link" href={`${home}white-papers/${p.slug}/`}>{p.title}</Link>
                  <span className="ds-body-medium ds-variant home-paper-line"><time dateTime={p.date}>{new Date(`${p.date}T12:00:00Z`).toLocaleDateString(HTML_LANG[lang], { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</time> · {p.standfirst}</span>
                </span>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="ds-icon home-chevron"><path d="M9.4 18 8 16.6l4.6-4.6L8 7.4 9.4 6l6 6Z" /></svg>
              </li>
            ))}
          </ul>
        </section>
        {projects.length > 0 && (
          <section id="projects" aria-labelledby="projects-h">
            <span id="building" aria-hidden="true" /> {/* the old anchor, so existing #building links still land here */}
            <h2 className="ds-title-large" id="projects-h">{h.projectsHeading}</h2>
            <p className="ds-body-medium ds-variant">{h.projectsLede}</p>
            <ul role="list" className="home-projects">
              {projects.map((x) => (
                <li key={x.key} className="ds-card outlined home-project">
                  <span className="home-mark">{x.mark}</span>
                  <span className="home-project-text">
                    {x.external ? (
                      <a className="ds-title-large home-project-link" href={x.href} target="_blank" rel="noopener noreferrer" aria-label={`${x.name}: ${x.line} ${h.newTab}`}>{x.name}</a>
                    ) : (
                      <Link className="ds-title-large home-project-link" href={x.href} aria-label={`${x.name}: ${x.line}`}>{x.name}</Link>
                    )}
                    <span className="ds-body-medium ds-variant">{x.line}</span>
                  </span>
                  {x.external ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="ds-icon home-chevron" width={20} height={20}><path d="M5 21q-.825 0-1.412-.587T3 19V5q0-.825.588-1.412T5 3h7v2H5v14h14v-7h2v7q0 .825-.587 1.413T19 21Zm4.7-5.3-1.4-1.4L17.6 5H14V3h7v7h-2V6.4Z" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="ds-icon home-chevron"><path d="M9.4 18 8 16.6l4.6-4.6L8 7.4 9.4 6l6 6Z" /></svg>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="ds-body-small ds-variant home-ai">{d.hero.aiLine}</p>
        </div>
      </main>
    </>
  );
}
