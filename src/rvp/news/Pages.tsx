"use client";
// RVP System's three pages (design/specs/rvp-news.md): the news home, the systems index and one page per system.
// Rendered in the browser from the live feed (feed.ts, docs/adr/0006): the built page is only the frame. A section with nothing recorded is left out: no placeholders. Off these pages on purpose:
// article text, scores and confidence numbers, and any chart but the web of systems (Web.tsx). Pictures came in with Batch 30
// (Rod 12/6): outlet lead images are hot-linked and credited, never copied; system pictures carry their free license.
import { orderFor } from "../account/order";
import { Follow, useFollowed, useMyScores } from "@/rvp/account/slots";
import { Fragment, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FACET_TERMS, STORIES, SYSTEMS, belong, hubById, hubOf, hubPic, hubProfile, type Pic, storyUrl, type Hub, byPower, connections, known, sortSystems, storiesOf, type SystemSort, docOf, former, groupOf, layoutFor, type PageSection, newsUrl, profile, relClass, relOf, rolesIn, type Rel, type RelLabel, systemBySlug, systemUrl, type Claim, type Lang, type Pair, type Story, type System, type Tie } from "./data";
import { loadPlace, placesIn, savePlace, sectionsFor, stateName, type Place } from "./place";
import { DocCard, DocView, Ext, Glance } from "./Doc";
import { firstSeen, matchStory, matchSystem, trending } from "./find";
import { useFeed } from "./feed";
import { setWords, words, type NewsWords } from "./words";
import { Web } from "./Web";
import { star } from "./weblayout";

const other = (lang: Lang): Lang => (lang === "en" ? "es" : "en");
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// "por encima de" + "el empleo" reads "del empleo".
const join = (lang: Lang, s: string) => (lang === "es" ? s.replace(/\b(de|a) el\b/g, (_, p) => `${p}l`) : s);
const fmt = { en: new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }), es: new Intl.DateTimeFormat("es-419", { dateStyle: "long", timeZone: "UTC" }) };
const day = (lang: Lang, on: string) => fmt[lang].format(new Date(`${on}T00:00:00Z`));
const When = ({ lang, on }: { lang: Lang; on: string | null }) => (on ? <time dateTime={on}>{day(lang, on)}</time> : <>{words(lang).noDate}</>);
const EXT = <svg viewBox="0 0 24 24" aria-hidden="true" className="ds-icon rvpn-ext"><path d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14ZM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /></svg>;
const SAID = <svg viewBox="0 0 24 24" aria-hidden="true" className="ds-icon"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-4 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v11h16V5Z" /></svg>;
const SHOWN = <svg viewBox="0 0 24 24" aria-hidden="true" className="ds-icon"><path d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 2H6v16h12V9h-5ZM8 12h8v2H8Zm0 4h5v2H8Z" /></svg>;

/** A link's text with the external-link icon: the last word and the icon stay on one line. */
const Out = ({ text }: { text: string }) => { const i = text.lastIndexOf(" "); return <>{text.slice(0, i + 1)}<span className="rvpn-nw">{text.slice(i + 1)}{EXT}</span></>; };
const Name = ({ lang, s }: { lang: Lang; s: System }) => <Link href={systemUrl(lang, s)}>{s.name[lang]}</Link>;
// Inside a sentence a name carries the article it needs ("a member of the Democratic Party", "criticó a la Legislatura").
const the = (lang: Lang, s: System) => (s.article[lang] ? `${s.article[lang]} ` : "");
// The sentence for a relation; a plural name takes the plural verb ("Sindicatos … se opusieron a …"). One that has
// ended reads in the past with its last day (design/specs/rvp-news.md "Former ties"): "{a} was a member of {b} until {date}."
const relation = (lang: Lang, type: string, from: System, past = false) => { const w = words(lang), k = type as keyof typeof w.link; return (past ? w.linkWas[k] : from.plural ? w.linkPlural[k] : w.link[k]) ?? "{a} · {b}"; };
/** A tie as one plain sentence: "NRDC opposed Gavin Newsom." */
const sentence = (lang: Lang, t: Tie) => join(lang, fill(relation(lang, t.type, t.from, former(t)), { a: t.from.name[lang], b: the(lang, t.to) + t.to.name[lang], date: t.end ? day(lang, t.end) : "" }));
/** The source: the outlet's name, linking to the article in a new tab. */
const Source = ({ lang, story }: { lang: Lang; story: Story }) => <Ext className="rvpn-src" href={story.url}><Out text={story.outlet.name[lang]} /></Ext>;
const Under = ({ lang, on, story, lead }: { lang: Lang; on: string | null; story: Story; lead?: string | null }) => (
  <span className="supporting">{lead ? <>{lead} · </> : null}{on ? <><When lang={lang} on={on} /> · </> : null}<Source lang={lang} story={story} /></span>
);
/** A picture in a fixed frame so nothing jumps; it hides itself if the host refuses it. An outlet's photo credits the
 *  outlet and links its article; a licensed one shows its author and license and links the file's page (Batch 30). */
function Picture({ lang, pic, from, kind }: { lang: Lang; pic: Pic; from?: Story; kind: "card" | "lead" | "portrait" | "avatar" }) {
  const [gone, setGone] = useState(false);
  if (gone) return null;
  const img = <img src={pic.u} alt={pic.alt ?? ""} width={pic.w} height={pic.h} loading={kind === "card" || kind === "avatar" ? "lazy" : "eager"} decoding="async"
    onError={() => setGone(true)} className={`rvpn-pic ${kind}${pic.role === "logo" ? " logo" : ""}`} />;
  if (kind === "avatar") return img;
  const credit = from
    ? <>{pic.credit ? `${pic.credit} / ` : ""}<Ext href={from.url}>{from.outlet.name[lang]}</Ext></>
    : <Ext href={pic.page ?? pic.u}>{[pic.attr ?? pic.author, pic.license].filter(Boolean).join(", ")}</Ext>;
  return <figure className={`rvpn-fig ${kind}`}>{img}<figcaption className="ds-caption">{words(lang).photo}: {credit}</figcaption></figure>;
}
// shortcut: a list avatar has no room for a credit line, so only pictures whose license asks none (public domain, CC0)
// show there; CC BY ones appear on the system page with their credit.
const freeOfCredit = (p?: Pic) => Boolean(p && !/^CC BY/.test(p.license ?? "CC BY"));

/** One plain phrase where the source is weak; never a confidence number. */
function weak(lang: Lang, c: Claim) {
  if (c.attr !== "characterization") return null;
  const w = words(lang).weak;
  return c.cat === "resource" ? w.estimate : c.story.roles.some((r) => r.system === c.story.author && r.role === "commentator") ? w.columnist : w.other;
}
const GROUPS = ["person", "party", "organization", "group", "place", "other", "source"] as const;
type Group = (typeof GROUPS)[number];
const ROLES = ["principal", "stakeholder", "commentator", "context"] as const;

/** Up to two things a story showed: what its principal did or said first, then the rest, as recorded. */
const showed = (t: Story) => { const lead = t.roles.find((r) => r.role === "principal")?.system; return [...t.claims.filter((c) => c.system === lead), ...t.claims.filter((c) => c.system !== lead)].slice(0, 2); };

/** Who acted and who is affected across a story's sources, linked; a line only when known. */
const Who = ({ h, lang }: { h: Hub; lang: Lang }) => <>{(["principal", "stakeholder"] as const).map((role) => {
  const who = [...new Set(h.sources.flatMap((t) => t.roles.filter((x) => x.role === role).map((x) => x.system)))];
  return who.length ? <p key={role} className="rvpn-who">{words(lang).role[role]}: {who.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Name lang={lang} s={s} /></span>)}</p> : null;
})}</>;
/** A story's outlet, or how many outlets told it, and its latest day. */
const Meta = ({ h, lang }: { h: Hub; lang: Lang }) => <p className="ds-caption">{h.sources.length > 1 ? fill(words(lang).outletsN, { n: h.sources.length }) : h.sources[0].outlet.name[lang]} · <When lang={lang} on={h.to} /></p>;
/** One card per story, the same for every story: outlet and day, title, who acted and who is affected. Under a section heading, so its title is an h3. */
const Card = ({ t, lang }: { t: Story; lang: Lang }) => { const h = hubOf(t), lead = hubPic(h); return (
  <li className="ds-card outlined rvpn-lead rvpn-story">{lead && <Picture lang={lang} pic={lead.pic} from={lead.from} kind="card" />}<Meta h={h} lang={lang} /><h3 className="ds-title-large"><Link href={storyUrl(lang, h)}>{h.title[lang]}</Link></h3><Who h={h} lang={lang} /></li>
); };
/** One entry per story: its first article in the list stands for it. */
const onePerStory = (list: Story[]) => list.filter((t, i) => list.findIndex((x) => hubOf(x) === hubOf(t)) === i);

const PAGE = 5;
/** A section of the home: one card per story and an in-place More. A section with nothing is left out. */
function StorySection({ id, title, sub, list: all, lang }: { id: string; title: string; sub?: string; list: Story[]; lang: Lang }) {
  const w = words(lang), [n, setN] = useState(PAGE), list = onePerStory(all);
  if (!list.length) return null;
  return (
    <section className="rvpn-section" aria-labelledby={id}>
      <div className="rvpn-shead"><h2 id={id} className="ds-title-large">{title}</h2>{sub && <p className="ds-body-medium ds-variant">{sub}</p>}</div>
      <ul className="rvpn-cards" role="list">{list.slice(0, n).map((t) => <Card key={t.id} t={t} lang={lang} />)}</ul>
      {list.length > n && <button type="button" className="ds-btn text rvpn-more" onClick={() => setN(n + PAGE * 2)}>{w.moreStories.replace("{n}", String(list.length - n))}</button>}
    </section>
  );
}

/** The visitor's state and city, saved only in this browser. Offers only places that have a story. */
function PlaceBar({ lang, place, onChange }: { lang: Lang; place: Place | null; onChange: (p: Place | null) => void }) {
  const w = words(lang), { states, cities } = placesIn(STORIES), [open, setOpen] = useState(false);
  const byName = [...states].sort((a, b) => stateName(a, lang).localeCompare(stateName(b, lang), lang));
  const cityList = place ? [...(cities.get(place.state) ?? [])].sort((a, b) => a.localeCompare(b)) : [];
  const where = place ? [place.city, stateName(place.state, lang)].filter(Boolean).join(", ") : w.placeTitle;
  return (
    <section className="rvpn-place" aria-labelledby="place-h">
      <div className="rvpn-place-bar">
        <div><h2 id="place-h" className="ds-title-medium">{where}</h2><p className="ds-caption">{w.placeNote}</p></div>
        <button type="button" className="ds-btn outlined" aria-expanded={open} aria-controls="place-fields" onClick={() => setOpen(!open)}>{w.placeChange}</button>
      </div>
      <div id="place-fields" className="rvpn-place-fields" hidden={!open}>
        <div className="ds-field">
          <label htmlFor="place-state">{w.placeState}</label>
          <select id="place-state" className="ds-select" value={place?.state ?? ""} onChange={(e) => onChange(e.target.value ? { state: e.target.value, city: "" } : null)}>
            <option value="">{w.placeNone}</option>
            {byName.map((c) => <option key={c} value={c}>{stateName(c, lang)}</option>)}
          </select>
        </div>
        {cityList.length > 0 && (
          <div className="ds-field">
            <label htmlFor="place-city">{w.placeCity}</label>
            <select id="place-city" className="ds-select" value={place?.city ?? ""} onChange={(e) => place && onChange({ state: place.state, city: e.target.value })}>
              <option value="">{w.placeAnyCity}</option>
              {cityList.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        )}
      </div>
    </section>
  );
}

/** The news home. Its fixed text is the same while the feed is on its way (`children` then stand where the stories go). */
function NewsHome({ lang, busy, children }: { lang: Lang; busy?: boolean; children?: ReactNode }) {
  const w = words(lang);
  // Signed in with a saved result (docs/adr/0007): best match first inside each section, never hidden, and one tap back to newest first.
  const scores = useMyScores(lang), [newest, setNewest] = useState(false), followed = useFollowed(lang);
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => setPlace(loadPlace()), []);
  const pick = (p: Place | null) => { setPlace(p); savePlace(p); };
  const mine = !!scores && FACET_TERMS.length > 0 && !newest;
  const sec = sectionsFor(STORIES, place), ord = (l: Story[]) => (mine ? orderFor(l, scores, FACET_TERMS) : l);
  const state = place ? stateName(place.state, lang) : "";
  // Batch 27 "For you": stories with a followed system in them or a followed topic among their terms. Attention, not agreement.
  const yours = followed?.length ? ord(STORIES.filter((t) => t.roles.some((r) => followed.includes(r.system.id)) || t.terms.some((k) => followed.includes(k)))) : [];
  const shown = [
    { key: `l${place?.state}${place?.city}`, id: "sec-local", title: w.secLocal, sub: place?.city, list: ord(sec.local) },
    { key: `s${place?.state}`, id: "sec-state", title: w.secState, sub: state, list: ord(sec.state) },
    { key: "c", id: "sec-country", title: w.secCountry, sub: undefined, list: ord(sec.country) },
    { key: "o", id: "sec-other", title: w.secOther, sub: undefined, list: ord(sec.other) },
  ];
  // Two columns from the sections that have stories: near-you on the left, and with no place picked Country | Other places.
  const full = shown.filter((x) => x.list.length), near = shown.slice(0, 2).filter((x) => x.list.length);
  const cols = near.length ? [near, full.filter((x) => !near.includes(x))] : [full.slice(0, 1), full.slice(1)];
  return (
    <main id="main" className="ds-container ds-stack rvpn-page home" aria-busy={busy || undefined}>
      <h1 className="ds-headline-large">{mine ? w.forYou : w.news}</h1>
      <p className="ds-body-large ds-variant">{w.newsLede}</p>
      {!children && <PlaceBar lang={lang} place={place} onChange={pick} />}
      {scores && FACET_TERMS.length > 0 && !children ? (
        <p className="ds-body-medium ds-variant rvpn-order" role="status">{mine ? w.orderedMine : w.orderedNewest}{" "}
          <button type="button" className="ds-btn text" onClick={() => setNewest(!newest)}>{mine ? w.showNewest : w.showMine}</button></p>
      ) : !children && !scores ? (
        <p className="rvpn-invite">{w.inviteText} <Link href={newsUrl(lang, "test")}>{w.test}</Link></p>
      ) : null}
      {children ?? (
        <>
          {followed && !followed.length && <p className="rvpn-invite">{w.followEmpty} <Link href={newsUrl(lang, "systems")}>{w.followBrowse}</Link></p>}
          <StorySection id="sec-following" title={w.secFollowing} list={yours} lang={lang} />
          <nav className="rvpn-jump" aria-label={w.jumpLabel}>{shown.filter((x) => x.list.length).map((x) => <a key={x.id} className="ds-chip" href={`#${x.id}`}>{x.title}</a>)}</nav>
          <div className="rvpn-grid">
            {cols.map((col, i) => <div key={i} className="rvpn-col">{col.map((x) => <StorySection key={x.key} id={x.id} title={x.title} sub={x.sub} list={x.list} lang={lang} />)}</div>)}
          </div>
        </>
      )}
    </main>
  );
}

// Batch 32 item G: a relationship's color never carries meaning alone; each chip also has a glyph, the label in words,
// the count behind it and the day it last changed, so it reads in grayscale and to a screen reader with nothing hidden.
const REL_GLYPH: Record<RelLabel, string> = { cooperates_with: "⇄", conflicts_with: "✕", coerces: "→", is_coerced_by: "←", mixed: "~", unclear: "?" };
function RelChip({ lang, r }: { lang: Lang; r: Rel }) {
  const w = words(lang);
  return (
    <span className={`rvpn-relchip ${relClass(r.l)}${r.n >= 6 ? " strong" : ""}`}>
      <span aria-hidden="true">{REL_GLYPH[r.l]}</span> {w.rel[r.l]} · {fill(w.relCount, { k: r.k, n: r.n })}{r.since && <> · {fill(w.relSince, { date: day(lang, r.since) })}</>}
    </span>
  );
}
/** One small legend wherever the relationship colors appear: only the labels present. */
function RelKey({ lang, labels }: { lang: Lang; labels: RelLabel[] }) {
  const w = words(lang), shown = (Object.keys(REL_GLYPH) as RelLabel[]).filter((l) => labels.includes(l));
  return (
    <div className="rvpn-relkey ds-body-small">
      <p className="ds-label-medium">{w.relKey}</p>
      <ul className="rvpn-key" role="list">{shown.map((l) => <li key={l}><span className={`rvpn-relchip ${relClass(l)}`}><span aria-hidden="true">{REL_GLYPH[l]}</span> {w.rel[l]}</span></li>)}</ul>
    </div>
  );
}

/** A system's ties: its small web, each drawn tie in words (ended ones after, in the past tense, never drawn), then the systems it only shares a story with. */
function Connections({ lang, s }: { lang: Lang; s: System }) {
  const w = words(lang), c = connections(s, lang), phone = star(s, lang, false), wide = star(s, lang, true), label = `${w.connections}: ${s.name[lang]}`;
  if (!c.drawn.length && !c.former.length && !c.shared.length) return null;
  const rels = [...c.drawn, ...c.former, ...c.shared].map((x) => relOf(s, x.other)).filter((r): r is Rel => r !== null);
  const row = (o: System, under: string) => {
    const r = relOf(s, o);
    return <li key={o.id}><Link href={systemUrl(lang, o)} className="ds-list-item interactive"><span className="text"><span className="headline">{o.name[lang]}</span>{r && <RelChip lang={lang} r={r} />}<span className="supporting">{under}</span></span></Link></li>;
  };
  return (
    <Section id="connections" title={w.connections} sub={w.connectionsSub}>
      {phone && wide && (
        <div className="ds-card outlined rvpn-webcard">
          <Web lang={lang} d={phone} label={label} here={s.id} className="phone" />
          <Web lang={lang} d={wide} label={label} here={s.id} className="mid" />
        </div>
      )}
      {rels.length > 0 && <RelKey lang={lang} labels={rels.map((r) => r.l)} />}
      {c.drawn.length + c.former.length > 0 && <ul className="ds-card outlined ds-list" role="list">{[...c.drawn, ...c.former].map((d) => row(d.other, d.ties.map((t) => sentence(lang, t)).join(" ")))}</ul>}
      {c.shared.length > 0 && (
        <>
          <h3 className="ds-title-medium" id="same-stories">{w.sameStories}</h3>
          <ul className="ds-card outlined ds-list" role="list" aria-labelledby="same-stories">{c.shared.map((x) => row(x.other, x.n === 1 ? w.same1 : fill(w.sameN, { n: x.n })))}</ul>
        </>
      )}
    </Section>
  );
}

/** Who belongs where: a card per body with its members by party, then per party for members in no body here; former members last, one to a line. No counts, colors or icons. */
function Belong({ lang }: { lang: Lang }) {
  const w = words(lang), groups = belong(lang);
  const [n, setN] = useState(10);
  // A body's card says each member's roles once ("Satya Nadella, CEO and chair"); "legislator" is every seat in a legislature, so it goes unsaid.
  const roles = (s: System, body?: System) => { const r = body ? rolesIn(s, body).filter((x) => x !== "legislator").map((x) => w.roles[x as keyof typeof w.roles] ?? x) : []; return r.length ? ` (${new Intl.ListFormat(lang, { type: "conjunction" }).format(r)})` : ""; };
  const names = (list: System[], body?: System) => list.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Name lang={lang} s={s} />{roles(s, body)}</span>);
  const was = (list: { member: System; end: string }[]) => list.length > 0 && (
    <div><dt className="ds-label-large">{w.formerMembers}</dt>{list.map((f) => <dd key={f.member.id}><Name lang={lang} s={f.member} />{fill(w.until, { date: day(lang, f.end) })}</dd>)}</div>
  );
  if (!groups.length) return null;
  return (
    <section className="ds-stack" aria-labelledby="belong">
      <h2 className="ds-feed-title" id="belong">{w.belongTitle}</h2>
      <p className="ds-body-medium ds-variant">{w.belongLede}</p>
      <div className="rvpn-belong">
        {groups.slice(0, n).map((g) => (
          <div key={g.group.id} className="ds-card outlined ds-stack">
            <h3 className="ds-title-medium"><Link href={systemUrl(lang, g.group)}>{g.group.name[lang]}</Link></h3>
            {g.partOf && <p className="ds-caption">{fill(g.partOfEnd ? w.wasPartOf : w.partOf, { name: the(lang, g.partOf) + g.partOf.name[lang], date: g.partOfEnd ? day(lang, g.partOfEnd) : "" })}</p>}
            {g.group.kind === "party" ? <>{g.rows.length > 0 && <p className="rvpn-rel">{names(g.rows[0].members)}</p>}{g.former.length > 0 && <dl className="rvpn-roles">{was(g.former)}</dl>}</> : (
              <dl className="rvpn-roles">
                {/* Party is a person's field: a body where nobody has one (a company) lists its members with no party heading. */}
                {g.rows.map((r) => <div key={r.party?.id ?? "none"}>{(r.party || g.rows.length > 1) && <dt className="ds-label-large">{r.party ? <Name lang={lang} s={r.party} /> : w.noParty}</dt>}<dd>{names(r.members, g.group)}</dd></div>)}
                {was(g.former)}
              </dl>
            )}
          </div>
        ))}
      </div>
      {groups.length > n && <button type="button" className="ds-btn text rvpn-more" onClick={() => setN(n + 20)}>{w.moreStories.replace("{n}", String(groups.length - n))}</button>}
    </section>
  );
}

const SORT_KEY = "rvp-systems-sort", SORTS: SystemSort[] = ["power", "mine", "recent", "az"], STEP = 24, SHORT = 8;
/** One system as a list row: picture, name, then its kind, a line from its schema and how many stories it is in. */
function Row({ lang, s, g }: { lang: Lang; s: System; g: Group }) {
  const w = words(lang), n = storiesOf(s).length;
  return <li><Link href={systemUrl(lang, s)} className="ds-list-item interactive"><span className="text"><span className="headline">{freeOfCredit(s.pic) && <Picture lang={lang} pic={s.pic!} kind="avatar" />}{s.name[lang]}</span><span className="supporting">{w.kind[g]} · <DocCard lang={lang} s={s} />{docOf(s) && " · "}{n === 0 ? null : n === 1 ? w.in1 : fill(w.inN, { n })}</span></span></Link></li>;
}
const Rows = ({ lang, list, groups }: { lang: Lang; list: System[]; groups: Map<System, Group> }) =>
  <ul className="ds-card outlined ds-list" role="list">{list.map((s) => <Row key={s.id} lang={lang} s={s} g={groups.get(s)!} />)}</ul>;
/**
 * The systems page (Batch 31, Rod 12/6): a search, kind chips and a state menu, all kept in the address (?q=, kind=, state=)
 * so a view can be shared. With nothing asked it opens on Trending and Recently added, then every system 24 at
 * a time. Placeholder members with nothing known stay out of the lists and are found by search.
 */
function SystemsIndex({ lang }: { lang: Lang }) {
  const w = words(lang), scores = useMyScores(lang), canMine = !!scores && FACET_TERMS.length > 0;
  const q = useSearchParams(), router = useRouter(), path = usePathname();
  const ask = q.get("q") ?? "", kind = (q.get("kind") ?? "") as Group | "", state = q.get("state") ?? "";
  const [text, setText] = useState(ask), [n, setN] = useState(STEP);
  const [sort, setSort] = useState<SystemSort>("power");
  useEffect(() => { try { const v = localStorage.getItem(SORT_KEY) as SystemSort; if (SORTS.includes(v)) setSort(v); } catch { /* private mode: keep the default */ } }, []);
  useEffect(() => { setText(ask); setN(STEP); }, [ask, kind, state]);
  const mode = sort === "mine" && !canMine ? "power" : sort;
  const pick = (v: SystemSort) => { setSort(v); setN(STEP); try { localStorage.setItem(SORT_KEY, v); } catch { /* not saved */ } };
  // Each change rewrites the address in place: no new history entry per letter typed.
  const go = (next: Record<string, string>) => {
    const p = new URLSearchParams(q.toString());
    for (const [k, v] of Object.entries(next)) { if (v) p.set(k, v); else p.delete(k); }
    router.replace(p.size ? `${path}?${p}` : path, { scroll: false });
  };
  // Worked out once per feed read: the kind each system is listed as is the slow part (it scans every record).
  const groups = useMemo(() => new Map(SYSTEMS.map((s) => [s, groupOf(s) as Group])), [SYSTEMS]);
  const states = useMemo(() => [...new Set(SYSTEMS.map((s) => s.region).filter((r): r is string => !!r && r.startsWith("US-")))].sort((a, b) => stateName(a, lang).localeCompare(stateName(b, lang), lang)), [SYSTEMS, lang]);
  const kinds = GROUPS.filter((g) => [...groups.values()].includes(g));
  const term = text.trim();
  const pool = SYSTEMS.filter((s) => (!kind || groups.get(s) === kind) && (!state || s.region === state) && (term || known(s)));
  const hits = term ? pool.map((s) => ({ s, m: matchSystem(term, s) })).filter((x) => x.m > 0) : [];
  const list = term ? hits.sort((a, b) => b.m - a.m || byPower(lang)(a.s, b.s)).map((x) => x.s) : sortSystems(pool, mode, lang, scores);
  const stories = term ? STORIES.filter((t) => matchStory(term, t) > 0) : [];
  const now = Date.now(), front = !term && !kind && !state;
  const added = front ? pool.map((s) => ({ s, on: firstSeen(s) })).filter((x) => x.on).sort((a, b) => b.on!.localeCompare(a.on!)).slice(0, SHORT).map((x) => x.s) : [];
  const hot = front ? trending(pool, now).slice(0, SHORT) : [];
  return (
    <main id="main" className="ds-container ds-stack rvpn-page">
      <h1 className="ds-headline-large">{w.systems}</h1>
      <form role="search" className="ds-stack rvpn-find" onSubmit={(e) => { e.preventDefault(); go({ q: term }); }}>
        <div className="ds-field">
          <label htmlFor="systems-q">{w.searchLabel}</label>
          <input id="systems-q" type="search" className="ds-input" value={text} placeholder={w.searchPlaceholder} enterKeyHint="search" autoComplete="off"
            onChange={(e) => { setText(e.target.value); setN(STEP); go({ q: e.target.value.trim() }); }} />
        </div>
        <div className="rvpn-chips" role="group" aria-label={w.kindFilter}>
          {kinds.map((g) => <button key={g} type="button" className="ds-chip" aria-pressed={kind === g} onClick={() => go({ kind: kind === g ? "" : g })}>{w.group[g]}</button>)}
        </div>
        <div className="rvpn-filters">
          {states.length > 0 && <div className="ds-field">
            <label htmlFor="systems-state">{w.stateFilter}</label>
            <select id="systems-state" className="ds-select" value={state} onChange={(e) => go({ state: e.target.value })}>
              <option value="">{w.anyState}</option>
              {states.map((r) => <option key={r} value={r}>{stateName(r, lang)}</option>)}
            </select>
          </div>}
          {!term && <div className="ds-field">
            <label htmlFor="systems-sort">{w.sortLabel}</label>
            <select id="systems-sort" className="ds-select" value={mode} onChange={(e) => pick(e.target.value as SystemSort)}>
              <option value="power">{w.sortPower}</option>
              {canMine && <option value="mine">{w.sortMine}</option>}
              <option value="recent">{w.sortRecent}</option>
              <option value="az">{w.sortAz}</option>
            </select>
          </div>}
          {(term || kind || state) && <button type="button" className="ds-btn text" onClick={() => { setText(""); go({ q: "", kind: "", state: "" }); }}>{w.clearFilters}</button>}
        </div>
      </form>
      {hot.length > 0 && <Section id="trending" title={w.trending} sub={w.trendingSub}><Rows lang={lang} list={hot} groups={groups} /></Section>}
      {added.length > 0 && <Section id="added" title={w.added} sub={w.addedSub}><Rows lang={lang} list={added} groups={groups} /></Section>}
      <Section id="all" title={term ? w.searchLabel : kind ? w.group[kind] : w.allSystems} sub={list.length ? fill(w.shownOf, { n: Math.min(n, list.length), total: list.length }) : undefined}>
        {list.length ? <Rows lang={lang} list={list.slice(0, n)} groups={groups} /> : <p className="ds-body-medium" role="status">{w.noMatch}</p>}
        {list.length > n && <button type="button" className="ds-btn tonal rvpn-more" onClick={() => setN(n + STEP)}>{w.loadMore}</button>}
      </Section>
      {stories.length > 0 && <StorySection id="found-stories" title={w.storiesFound} list={stories} lang={lang} />}
      {front && <Belong lang={lang} />}
    </main>
  );
}

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section className="ds-stack" aria-labelledby={id}>
      <div><h2 className="ds-feed-title" id={id}>{title}</h2>{sub && <p className="ds-body-medium ds-variant rvpn-sub">{sub}</p>}</div>
      {children}
    </section>
  );
}
function Pairs({ lang, id, title, icon, pairs }: { lang: Lang; id: string; title: string; icon: ReactNode; pairs: Pair[] }) {
  const w = words(lang);
  return (
    <div className="ds-card outlined">
      <h3 className="ds-title-medium rvpn-side" id={id}>{icon}{title}</h3>
      <ul className="ds-list" role="list" aria-labelledby={id}>
        {pairs.map((p, i) => (
          <li key={i} className="ds-list-item"><span className="text">
            <span className="headline">{cap(join(lang, fill(w.over, { w: p.winner[lang], l: p.loser[lang] })))}</span>
            <Under lang={lang} on={p.on} story={p.claim.story} lead={p.event?.[lang]} />
          </span></li>
        ))}
      </ul>
    </div>
  );
}

function SystemPage({ lang, s }: { lang: Lang; s: System }) {
  const w = words(lang), p = profile(s);
  // Another system starts at the top (Next keeps the scroll for a search-param change); an #anchor keeps its place.
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0); }, []);
  // shortcut: only "not enough evidence" is built; once a stated choice is tested, the Held / Reversed / Untested rows
  // (design/specs/rvp-news.md) have to be built. Until then a system with a tested pair shows no comparison line at all,
  // and Database Administrator's publish check keeps such a pair out of the feed.
  const tested = Boolean(p.gap && (p.gap.enough || p.gap.held + p.gap.reversed > 0));
  const kind = s.kind === "state" || s.kind === "country" ? "place" : s.kind in w.kind ? (s.kind as keyof typeof w.kind) : "other";
  const sec: Partial<Record<PageSection, ReactNode>> = {
    glance: <Glance lang={lang} s={s} />,
    details: (
      <DocView lang={lang} s={s} />
    ),
    resources: (
      p.resources.length > 0 && (
        <Section id="resources" title={w.resources} sub={w.resourcesSub}>
          <ul className="ds-card outlined ds-list" role="list">
            {p.resources.map((c) => (
              <li key={c.id} className="ds-list-item"><span className="text">
                <span className="headline">{c.text[lang]}</span>
                <Under lang={lang} on={c.on} story={c.story} lead={[c.link === "loses" ? w.loses : null, weak(lang, c)].filter(Boolean).join(" · ") || null} />
              </span></li>
            ))}
          </ul>
        </Section>
      )
    ),
    values: (
      p.said.length + p.shown.length > 0 && (
        <Section id="values" title={w.values} sub={w.valuesSub}>
          <div className="rvpn-sides">
            {p.said.length > 0 && <Pairs lang={lang} id="said" title={w.said} icon={SAID} pairs={p.said} />}
            {p.shown.length > 0 && <Pairs lang={lang} id="shown" title={w.shown} icon={SHOWN} pairs={p.shown} />}
          </div>
          {!tested && <div className="ds-banner"><h3 className="ds-title-small">{w.compared}</h3><p>{w.notEnough} {w.untested}</p></div>}
        </Section>
      )
    ),
    processes: (
      p.processes.length > 0 && (
        <Section id="processes" title={w.processes} sub={w.processesSub}>
          <ul className="rvpn-plain">{p.processes.map((a) => <li key={a.ladder}>{cap(a.label[lang])}</li>)}</ul>
        </Section>
      )
    ),
    timeline: (
      p.timeline.length > 0 && (
        <Section id="timeline" title={w.timeline}>
          <ol className="rvpn-timeline" role="list">
            {p.timeline.map((e, i) => (
              <li key={i}>
                <p className="ds-caption"><When lang={lang} on={e.on} /></p>
                <p className="ds-body-large">{join(lang, fill(w.action[(e.type === "votes" && e.what?.en.startsWith("against ") ? "votedAgainst" : e.type) as keyof typeof w.action] ?? "{what}", { what: e.target ? the(lang, e.target) + e.target.name[lang] : e.what?.[lang] ?? "" }))}</p>
                <p className="ds-body-medium ds-variant"><Source lang={lang} story={e.claim.story} /></p>
              </li>
            ))}
          </ol>
        </Section>
      )
    ),
    backed: (
      p.links.length + p.formerLinks.length > 0 && (
        <Section id="backed" title={w.backed}>
          <ul className="ds-card outlined ds-list" role="list">
            {[...p.links, ...p.formerLinks].map((l, i) => {
              const [before, mid, after] = relation(lang, l.type, l.from, former(l)).split(/\{a\}|\{b\}/);
              return (
                <li key={i} className="ds-list-item"><span className="text">
                  <span className="headline">{l.claim.text[lang]}</span>
                  <span className="supporting rvpn-rel">{before}<Name lang={lang} s={l.from} />{join(lang, mid + the(lang, l.to))}<Name lang={lang} s={l.to} />{fill(after, { date: l.end ? day(lang, l.end) : "" })}</span>
                  <Under lang={lang} on={l.on} story={l.claim.story} />
                </span></li>
              );
            })}
          </ul>
        </Section>
      )
    ),
    connections: (
      <Connections lang={lang} s={s} />
    ),
    own_words: (
      p.ownWords.length > 0 && (
        <Section id="own-words" title={w.ownWords}>
          {p.ownWords.map((c) => (
            <figure key={c.id} className="rvpn-quote">
              {/* The quote stays in its original language; the Spanish page doesn't present a translation as the quote. */}
              <blockquote lang="en" className="ds-body-large">{c.quote}</blockquote>
              <figcaption className="ds-body-medium ds-variant">{c.on && <><When lang={lang} on={c.on} /> · </>}<Source lang={lang} story={c.story} /></figcaption>
            </figure>
          ))}
        </Section>
      )
    ),
    news: (
      p.stories.length > 0 && (
        <Section id="stories" title={w.stories}>
          <ul className="ds-card outlined ds-list" role="list">
            {onePerStory(p.stories).map((t) => {
              const role = t.roles.find((r) => r.system === s)?.role ?? (t.outlet === s ? "published" : "wrote");
              return (
                <li key={t.id} className="ds-list-item"><span className="text">
                  <span className="headline"><Link href={storyUrl(lang, hubOf(t))}>{hubOf(t).title[lang]}</Link></span>
                  <span className="supporting">{t.outlet.name[lang]} · <When lang={lang} on={t.date} /> · {w.role[role]}</span>
                </span></li>
              );
            })}
          </ul>
        </Section>
      )
    ),
  };
  return (
    <main id="main" className="ds-container ds-stack rvpn-page wide">
      <p><Link href={newsUrl(lang, "systems")} className="rvpn-back">{w.systems}</Link></p>
      {/* A company reads "Public company" rather than "Organization" (Batch 23); other schemas are names of one body, so they keep the kind. */}
      <header className="rvpn-syshead">{s.pic && <Picture lang={lang} pic={s.pic} kind="portrait" />}<div><p className="ds-overline">{docOf(s)?.schema.chain.includes("company") ? docOf(s)!.schema.title[lang] : w.kind[kind]}</p><h1 className="ds-headline-large">{s.name[lang]}</h1>{Follow && <Follow lang={lang} system={s.id} w={w} />}</div></header>
      {layoutFor(s).map((k) => <Fragment key={k}>{sec[k]}</Fragment>)}
    </main>
  );
}

/**
 * One story (Batch 29): its title and days, who took part across all its articles, what happened, the values it showed,
 * its facts with numbered notes to the articles that report each, then the articles themselves.
 */
function StoryPage({ lang, h }: { lang: Lang; h: Hub }) {
  const w = words(lang), p = hubProfile(h), note = (t: Story) => h.sources.indexOf(t) + 1;
  const roles = ROLES.filter((r) => p.roles.get(r)?.length);
  return (
    <main id="main" className="ds-container ds-stack rvpn-page wide">
      <p><Link href={newsUrl(lang)} className="rvpn-back">{w.news}</Link></p>
      <header>
        <p className="ds-overline">{w.story}</p>
        <h1 className="ds-headline-large">{h.title[lang]}</h1>
        <p className="ds-body-medium ds-variant"><When lang={lang} on={h.from} />{h.to && h.to !== h.from && <> – <When lang={lang} on={h.to} /></>}</p>
      </header>
      {(() => { const lead = hubPic(h); return lead && <Picture lang={lang} pic={lead.pic} from={lead.from} kind="lead" />; })()}
      {roles.length > 0 && (
        <dl className="ds-card outlined rvpn-roles">
          {roles.map((r) => <div key={r}><dt className="ds-label-large">{w.role[r]}</dt><dd>{p.roles.get(r)!.map((s, i) => <span key={s.id}>{i > 0 && ", "}<Name lang={lang} s={s} /></span>)}</dd></div>)}
        </dl>
      )}
      {p.events.length > 0 && (
        <Section id="happened" title={w.happened}>
          <ol className="rvpn-timeline" role="list">
            {p.events.map((e, i) => (
              <li key={i}>
                <p className="ds-caption"><When lang={lang} on={e.on} /></p>
                <p className="ds-body-large"><Name lang={lang} s={e.actor} />: {join(lang, fill(w.action[(e.type === "votes" && e.what?.en.startsWith("against ") ? "votedAgainst" : e.type) as keyof typeof w.action] ?? "{what}", { what: e.target ? the(lang, e.target) + e.target.name[lang] : e.what?.[lang] ?? "" }))} <sup><a href={`#src-${note(e.claim.story)}`}>{note(e.claim.story)}</a></sup></p>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {p.pairs.length > 0 && (
        <Section id="values" title={w.values} sub={w.valuesSub}>
          <ul className="ds-card outlined ds-list" role="list">
            {p.pairs.map((x, i) => (
              <li key={i} className="ds-list-item"><span className="text">
                <span className="headline"><Name lang={lang} s={x.system} />: {join(lang, fill(w.over, { w: x.winner[lang], l: x.loser[lang] }))}</span>
                <span className="supporting">{x.kind === "stated" ? w.said : w.shown}{x.event && <> · {x.event[lang]}</>} · <a href={`#src-${note(x.claim.story)}`}>{note(x.claim.story)}</a></span>
              </span></li>
            ))}
          </ul>
        </Section>
      )}
      {p.facts.length > 0 && (
        <Section id="facts" title={w.facts} sub={w.factsSub}>
          <ul className="rvpn-plain">
            {p.facts.map((f) => <li key={f.claim.id}>{f.claim.text[lang]} {f.sources.map((t) => <sup key={t.id}><a href={`#src-${note(t)}`}>{note(t)}</a></sup>)}</li>)}
          </ul>
        </Section>
      )}
      <Section id="sources" title={w.sourceList}>
        <ol className="ds-card outlined ds-list" role="list">
          {h.sources.map((t, i) => (
            <li key={t.id} id={`src-${i + 1}`} className="ds-list-item"><span className="text">
              <span className="headline">{i + 1}. <Ext href={t.url}><Out text={t.title[lang]} /></Ext></span>
              <span className="supporting">{t.outlet.hasPage ? <Name lang={lang} s={t.outlet} /> : t.outlet.name[lang]}{t.author && <> · <Name lang={lang} s={t.author} /></>} · <When lang={lang} on={t.date} /></span>
            </span></li>
          ))}
        </ol>
      </Section>
    </main>
  );
}

const TITLE = { home: "news", systems: "systems", story: "story" } as const;
type Where = { lang: Lang; page: "home" | "systems" | "story" };
/**
 * A page before its data (design/specs/rvp-news.md "Live data states"): the header, the back link and all fixed text stay,
 * so nothing jumps when the data arrives. `slug` is the system the address names, null for the index, and undefined in
 * the built page, which can't know.
 */
function Frame({ lang, page, slug, busy, children }: Where & { slug?: string | null; busy?: boolean; children: ReactNode }) {
  const w = words(lang);
  if (page === "home") return <NewsHome lang={lang} busy={busy}>{children}</NewsHome>;
  return (
    <main id="main" className={`ds-container ds-stack rvpn-page${slug ? " wide" : ""}`} aria-busy={busy || undefined}>
      {slug === null && <h1 className="ds-headline-large">{w.systems}</h1>}
      {slug && <p><Link href={newsUrl(lang, page === "story" ? "" : "systems")} className="rvpn-back">{page === "story" ? w.news : w.systems}</Link></p>}
      {children}
    </main>
  );
}
const Wait = (p: Where & { slug?: string | null }) => <Frame {...p} busy><p className="ds-body-medium ds-variant" role="status">{words(p.lang).loading}</p></Frame>;
function Live({ lang, page }: Where) {
  const q = useSearchParams(), w = words(lang), slug = page === "systems" ? q.get("s") : page === "story" ? q.get("id") ?? "" : null;
  const { state, retry } = useFeed(`${usePathname()}?${slug}`);
  const ready = slug !== null && state === "ready", s = ready && page === "systems" ? systemBySlug(slug) : null, h = ready && page === "story" ? hubById(slug) : null, missing = ready && !s && !h;
  // One built page serves every system and every story, so its tab title is set here: "Systems" until the name arrives.
  const title = `${s ? s.name[lang] : h ? h.title[lang] : missing ? w.notFound.title : w[TITLE[page]]} · ${w.name}`;
  useEffect(() => { if (state === "ready") document.title = title; }, [state, title]);
  if (state === "loading") return <Wait lang={lang} page={page} slug={slug} />;
  if (state === "error") return (
    <Frame lang={lang} page={page} slug={slug}>
      <p className="ds-body-large" role="alert">{w.loadError}</p>
      <p><button type="button" className="ds-btn tonal" onClick={retry}>{w.retry}</button></p>
    </Frame>
  );
  if (page === "home") return <NewsHome lang={lang} />;
  if (slug === null) return <SystemsIndex lang={lang} />;
  if (s) return <SystemPage key={s.id} lang={lang} s={s} />; // a fresh page per system, so moving to another starts at the top
  if (h) return <StoryPage lang={lang} h={h} />;
  // A name the data doesn't have: "Page not found", and only once the data has loaded.
  return (
    <main id="main" className="ds-container ds-stack rvpn-page">
      <h1 className="ds-headline-medium">{w.notFound.title}</h1>
      <p className="ds-body-large">{w.notFound.body}</p>
      <p><Link className="ds-btn" href={newsUrl(lang)}>{w.notFound.cta}</Link></p>
    </main>
  );
}
/** What a route renders: the news home, or the systems page (the index, or the one system its address names with ?s=). */
export function News({ lang, page, w }: { lang: Lang; page: Where["page"]; w: NewsWords }) {
  setWords(lang, w);
  // useSearchParams needs the boundary in a static export; its fallback is what the built page shows.
  return <Suspense fallback={<Wait lang={lang} page={page} />}><Live lang={lang} page={page} /></Suspense>;
}
