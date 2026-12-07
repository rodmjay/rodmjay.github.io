import { match } from "../account/order.ts";
// RVP System news: the stories the RPV classifier has read and a profile of each system in them (a system is a person,
// organization, party or place; Rod 12/3: "news site ... with page for each system").
// The data is read live (docs/adr/0006, Rod 12/5: "It has to be data driven"): the browser fetches one feed (feed.ts),
// load() turns it into what the pages read, and the exports below are live bindings that change on each load. The feed
// carries only what the database marks published: `db` is the classifier's rows (English, as stored) and `words` holds
// our headlines, display names and the Spanish. A record the browser can't resolve is left out and reported, never drawn
// half-made; `strict` (the tests and scripts/rvp-feed-check.mjs) makes any such problem an error.
export type Lang = "en" | "es";
export type Text = { en: string; es: string };
export type Role = "principal" | "stakeholder" | "commentator" | "context";
/** A picture: an outlet's lead image (hot-linked, credited) or a licensed one (Commons, with license and author). */
export type Pic = { u: string; w?: number; h?: number; alt?: string; cap?: string; credit?: string; page?: string; license?: string; author?: string; attr?: string; role?: string };
export type System = { pic?: Pic; id: string; slug: string; name: Text; kind: string; qid: string | null; power: number | null; seen: string | null; region?: string | null; hasPage: boolean; article: { en?: string; es?: string }; plural: boolean };
export type Story = { pic?: Pic; id: string; url: string; date: string | null; title: Text; outlet: System; author: System | null; roles: { system: System; role: Role }[]; claims: Claim[]; terms: string[]; place: { country: string | null; region: string | null; locality: string | null } };
export type Claim = { id: string; system: System; about: System | null; cat: string; link: string | null; attr: string; text: Text; quote: string | null; speaker: System | null; story: Story; on: string | null };
export type Pair = { system: System; winner: Text; loser: Text; kind: "stated" | "revealed"; event: Text | null; on: string | null; claim: Claim };
export type Event = { actor: System; type: string; target: System | null; what: Text | null; on: string; claim: Claim };
export type Link = { from: System; to: System; type: string; on: string | null; claim: Claim; end: string | null };
/** A tie the web draws as a line: a recorded relation with a claim behind it, or a membership with a source. `end` is the day it ended, where one is recorded. */
export type Tie = { from: System; to: System; type: string; story: Story; end: string | null };
export type Gap = { held: number; reversed: number; untested: number; enough: boolean };


export type Words = { headlines: Record<string, Partial<Text>>; names: Record<string, Text>; articles: Record<string, { en?: string; es?: string }>; plural: string[]; ownWords: Record<string, string>; claims: Record<string, string>; phrases: Record<string, string> };
export type Db = {
  systems: { id: string; name: string; kind: string; qid: string | null; power_order?: number | null; region?: string | null }[];
  sources: { id: string; url: string; outlet: string; author: string | null; date: string | null; roles: { s: string; r: string }[]; terms?: string[]; country?: string | null; region?: string | null; locality?: string | null }[];
  claims: { id: string; s: string; o: string | null; cat: string; attr: string; text: string; quote: string | null; src: string; on: string | null; link?: string }[];
  pairs: { s: string; w: string; l: string; kind: string; ev: string | null; on: string | null; c: string }[];
  events: { a: string; type: string; t: string | null; tt: string | null; on: string; c: string }[];
  links: { f: string; to: string; type: string; on: string | null; c: string; end?: string }[];
  members: { m: string; p: string; kind: string; src: string; end?: string; roles?: string[] }[];
  abilities: { s: string; ladder: string; rung: number; label: string; c: string }[];
  gaps: { s: string; held: number; reversed: number; untested: number; enough: boolean }[];
};
/** What the feed function answers (rpv/functions/rvp-feed in the personal repo; the SQL is Database Administrator's). */
/** facets: the reviewed map from the test's nine facets to story topics (ADR 0007), used only to order a signed-in person's stories. */
export type FacetTerm = { facet: string; term: string; weight: number };
/** rpv 0030 (Batch 29): the articles grouped into stories by rule; `titles` is a hand-set title or the first headline. */
export type StoryFeed = { list: { id: string; from?: string; to?: string; sources: string[] }[]; titles: Record<string, Partial<Text>> };
export type Feed = { v: 1; db: Db; words: Words; docs?: Docs; facets?: FacetTerm[]; stories?: StoryFeed; images?: { sources?: Record<string, Pic>; systems?: Record<string, Pic> }; layouts?: Record<string, Layout>; relationships?: RelRow[] };
/** rpv 0043 (Batch 32 item G): a pair's derived relationship label, read from a's side; "k of n interactions", since the last flip. */
export type RelLabel = "cooperates_with" | "conflicts_with" | "coerces" | "is_coerced_by" | "mixed" | "unclear";
type RelRow = { a: string; b: string; l: RelLabel; n: number; k: number; since: string | null; last: string | null };
export type Rel = { l: RelLabel; n: number; k: number; since: string | null; last: string | null };
const REL_LABELS: RelLabel[] = ["cooperates_with", "conflicts_with", "coerces", "is_coerced_by", "mixed", "unclear"];
/** rpv 0041 (Batch 32): a system page's section order and hidden sections, one row per schema; configuration, not code. */
export type Layout = { sections: string[]; hidden?: string[] };
/** A story: the articles (each a `Story` above, one outlet's piece) that tell the same news, earliest first. */
export type Hub = { id: string; title: Text; from: string | null; to: string | null; sources: Story[] };
/** Batch 17 (rpv 0017): a system's structured document and its effective JSON Schema; field types and sections are fixed. */
export type FieldType = "text" | "amount" | "date" | "rule" | "system" | "holders" | "systems" | "choice" | "series";
export type Field = { title: string; "x-title-es": string; "x-type": FieldType; "x-section": string; "x-priority": number };
export type Schema = { key: string; version: number; title: Text; chain: string[]; properties: Record<string, Field> };
export type Value = { v: unknown; src?: string; on?: string };
export type Doc = { schema: Schema; doc: Record<string, Value> };
export type Docs = { docs: ({ s: string } & Doc)[]; sections: { key: string; en: string; es: string }[]; systems: { id: string; name: string; es: string | null; kind: string }[] };
type Ability = { system: System; ladder: string; rung: number; label: Text; claim: Claim };
type Member = { member: System; parent: System; kind: string; story: Story; end: string | null; roles: string[] };

/** Stories, newest first; the ones with no recorded date go last, in the feed's order. */
export let STORIES: Story[] = [];
export let FACET_TERMS: FacetTerm[] = [];
/** The stories, newest first; every article is in exactly one. */
export let HUBS: Hub[] = [];
let HUB_OF = new Map<Story, Hub>();
export let SYSTEMS: System[] = [];
/** Every drawn tie, once per pair, direction and kind: current ones only. Appearing in the same story is not one (design/specs/rvp-news.md). */
export let TIES: Tie[] = [];
/** The ties that have ended: never drawn or counted, read as past sentences on both systems' pages. */
export let FORMER: Tie[] = [];
let OWNERS = new Set<System>(), STORY_SYSTEMS = new Map<System, Story[]>(), DOCS = new Map<System, Doc>(), BY_ID = new Map<string, System>();
export let SECTIONS: Docs["sections"] = [];
let LAYOUTS: Record<string, Layout> = {}, RELS = new Map<string, Rel>();
let TODAY = "", claimById = new Map<string, Claim>(), PAIRS: Pair[] = [], EVENTS: Event[] = [], LINKS: Link[] = [], RELATIONS: Link[] = [], ABILITIES: Ability[] = [], MEMBERS: Member[] = [],
  GAPS = new Map<string, Gap>(), DEGREE = new Map<System, number>();

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const former = (t: { end: string | null }) => t.end !== null && t.end <= TODAY;
class Skip extends Error {}
/** Each row through `f`; a row that can't be resolved (skip) is left out. */
const keep = <T, U>(rows: T[], f: (row: T) => U): U[] => rows.flatMap((row) => { try { return [f(row)]; } catch (e) { if (e instanceof Skip) return []; throw e; } });

/** Reads a feed into the bindings above and returns what was wrong with it (nothing, for a clean feed). */
export function load({ db, words, docs, facets, stories, images, layouts, relationships }: Feed, strict = false): string[] {
  LAYOUTS = layouts && typeof layouts === "object" ? layouts : {};
  // Unknown labels are dropped, never guessed into a color.
  RELS = new Map((Array.isArray(relationships) ? relationships : []).filter((r) => REL_LABELS.includes(r?.l) && typeof r.n === "number")
    .map((r) => [`${r.a}|${r.b}`, { l: r.l, n: r.n, k: r.k, since: r.since ?? null, last: r.last ?? null }]));
  FACET_TERMS = Array.isArray(facets) ? facets.filter((f) => typeof f?.facet === "string" && typeof f.term === "string" && typeof f.weight === "number") : [];
  const bad: string[] = [];
  const skip = (why: string): never => { bad.push(why); throw new Skip(why); };
  const es = (en: string | null): Text | null => {
    if (en == null) return null;
    const t = words.phrases[en];
    if (!t?.trim()) bad.push(`no Spanish for "${en}"`);
    return { en, es: t ?? en };
  };

  // The day the page is read (UTC). A tie that ended on or before it is former: no web draws it, nothing counts it, and the pages of
  // both systems say it in the past tense. One that ends later is still current (design/specs/rvp-news.md "Former ties").
  TODAY = new Date().toISOString().slice(0, 10);
  // shortcut: an end is a full day and its sentence is singular; a year- or month-only end ("hasta {date}") or an ended
  // tie from a plural name needs its wording from Designer first, so either one fails the build.
  const ended = (end: string | undefined, from: System, where: string) => {
    if (end === undefined) return null;
    if (!/^\d{4}-\d\d-\d\d$/.test(end) || from.plural) skip(`${where}: the end "${end}" isn't a full date, or ${from.id} is a plural name (no sentence for it yet)`);
    return end;
  };

  const byId = new Map<string, System>();
  for (const s of db.systems) {
    const name = words.names[s.id] ?? { en: s.name, es: s.name };
    byId.set(s.id, { id: s.id, slug: slugify(name.en), name, kind: s.kind, qid: s.qid, power: s.power_order ?? null, seen: null, region: s.region ?? null, hasPage: false, article: words.articles[s.id] ?? {}, plural: words.plural.includes(s.id) });
  }
  // Systems only a document names (offices, committees) come with the docs; their names are already the display names.
  for (const s of docs?.systems ?? []) if (!byId.has(s.id)) byId.set(s.id, { id: s.id, slug: slugify(s.name), name: { en: s.name, es: s.es ?? s.name }, kind: s.kind, qid: null, power: null, seen: null, hasPage: false, article: {}, plural: false });
  BY_ID = byId;
  // Batch 30: only https pictures; anything else is dropped, never shown.
  const pic = (p: Pic | undefined) => (p && typeof p.u === "string" && /^https:\/\//.test(p.u) ? p : undefined);
  for (const [id, p] of Object.entries(images?.systems ?? {})) { const s = byId.get(id); if (s) s.pic = pic(p); }
  const sys = (id: string | null, where: string): System => {
    const s = id ? byId.get(id) : undefined;
    if (!s) return skip(`${where}: unknown system ${id}`);
    return s;
  };

  const storyById = new Map<string, Story>();
  keep(db.sources, (o) => {
    const title = words.headlines[o.id], en = title?.en?.trim() || skip(`story ${o.id}: no headline`);
    if (!title?.es?.trim()) bad.push(`story ${o.id}: no Spanish headline`);
    if (!/^https:\/\//.test(o.url)) skip(`story ${o.id}: the link must be https`);
    storyById.set(o.id, { id: o.id, url: o.url, date: o.date, title: { en, es: title?.es?.trim() || en }, outlet: sys(o.outlet, `story ${o.id} outlet`),
      author: o.author ? sys(o.author, `story ${o.id} author`) : null, roles: o.roles.map((r) => ({ system: sys(r.s, `story ${o.id} role`), role: r.r as Role })), claims: [],
      terms: Array.isArray(o.terms) ? o.terms.filter((x) => typeof x === "string") : [],
      place: { country: o.country ?? null, region: o.region ?? null, locality: o.locality ?? null }, pic: pic(images?.sources?.[o.id]) });
  });

  claimById = new Map<string, Claim>();
  keep(db.claims, (c) => {
    const story = storyById.get(c.src), esText = words.claims[c.id];
    if (!story) return skip(`claim ${c.id}: unknown source ${c.src}`);
    if (!esText?.trim()) bad.push(`claim ${c.id}: no Spanish`);
    // A quote is shown only when it is the system's own words (the feed's ownWords), never a line of the outlet's prose.
    const speaker = words.ownWords[c.id] ? sys(words.ownWords[c.id], `ownWords ${c.id}`) : null;
    if (speaker && !c.quote) bad.push(`ownWords ${c.id}: the claim has no quote`);
    // A quote that no page shows stays out of the feed (Security 12/3).
    if (c.quote && !speaker) bad.push(`claim ${c.id}: its quote isn't listed in ownWords, so the feed should not carry it`);
    const claim: Claim = { id: c.id, system: sys(c.s, `claim ${c.id}`), about: c.o ? sys(c.o, `claim ${c.id} object`) : null, cat: c.cat, link: (c as { link?: string }).link ?? null, attr: c.attr,
      text: { en: c.text, es: esText ?? c.text }, quote: speaker ? c.quote : null, speaker, story, on: c.on };
    claimById.set(c.id, claim);
    story.claims.push(claim);
  });
  const claim = (id: string, where: string): Claim => {
    const c = claimById.get(id);
    if (!c) return skip(`${where}: unknown claim ${id}`);
    return c;
  };

  PAIRS = keep(db.pairs, (p) => ({ system: sys(p.s, "pair"), winner: es(p.w)!, loser: es(p.l)!, kind: p.kind as Pair["kind"], event: es(p.ev), on: p.on, claim: claim(p.c, "pair") }));
  EVENTS = keep(db.events, (e) => ({ actor: sys(e.a, "event"), type: e.type, target: e.t ? sys(e.t, "event target") : null, what: es(e.tt), on: e.on, claim: claim(e.c, "event") }));
  LINKS = keep(db.links, (l) => ({ from: sys(l.f, "link"), to: sys(l.to, "link"), type: l.type, on: l.on, claim: claim(l.c, "link"), end: ended(l.end, sys(l.f, "link"), `link ${l.c}`) }));
  ABILITIES = keep(db.abilities, (a) => ({ system: sys(a.s, "ability"), ladder: a.ladder, rung: a.rung, label: es(a.label)!, claim: claim(a.c, "ability") }));
  const story = (id: string, where: string): Story => {
    const t = storyById.get(id);
    if (!t) return skip(`${where}: unknown source ${id}`);
    return t;
  };
  // Memberships are in the feed only when a source backs them.
  // One row per system per body, its roles aggregated (rpv 0026, Batch 26); a repeat is a feed bug, an error when strict.
  const seenMember = new Set<string>();
  for (const m of db.members) { const k = `${m.m} ${m.p} ${m.kind}`; if (seenMember.has(k)) bad.push(`membership ${m.m} in ${m.p}: listed twice`); seenMember.add(k); }
  MEMBERS = keep(db.members, (m) => ({ member: sys(m.m, "member"), parent: sys(m.p, "member of"), kind: m.kind, story: story(m.src, "membership"), end: ended(m.end, sys(m.m, "member"), `membership ${m.m} in ${m.p}`), roles: m.roles ?? [] }));
  GAPS = new Map(db.gaps.map((g) => [g.s, { held: g.held, reversed: g.reversed, untested: g.untested, enough: g.enough } as Gap]));

  STORIES = [...storyById.values()].sort((a, b) => (a.date && b.date ? b.date.localeCompare(a.date) : a.date ? -1 : b.date ? 1 : 0));
  // Before rpv 0030 (or for an article it hasn't grouped yet) an article is a story of its own.
  HUB_OF = new Map();
  const hub = (id: string, list: Story[], title?: Partial<Text>) => {
    const sources = [...list].sort((a, b) => (a.date ?? "9").localeCompare(b.date ?? "9")), first = sources[0], dates = sources.map((t) => t.date).filter((d): d is string => !!d);
    const h: Hub = { id, title: { en: title?.en?.trim() || plain(first.title.en), es: title?.es?.trim() || plain(first.title.es) }, from: dates[0] ?? null, to: dates.at(-1) ?? null, sources };
    for (const t of list) HUB_OF.set(t, h);
    return h;
  };
  for (const g of stories?.list ?? []) {
    const list = g.sources.map((id) => storyById.get(id)).filter((t): t is Story => !!t && !HUB_OF.has(t));
    if (list.length) hub(g.id, list, stories?.titles[g.id]);
  }
  for (const t of STORIES) if (!HUB_OF.has(t)) hub(t.id, [t]);
  HUBS = [...new Set(HUB_OF.values())].sort((a, b) => (a.to && b.to ? b.to.localeCompare(a.to) : a.to ? -1 : b.to ? 1 : 0));

  // A system gets a page when something is recorded about it (a claim of its own, a part in a story, a link, an action) or it
  // published or wrote a story (design/specs/rvp-news.md). The untouched ones (the 50 states) have none.
  OWNERS = new Set([...claimById.values()].map((c) => c.system));
  for (const c of claimById.values()) c.system.hasPage = true; // being only a claim's object gives no page: no page lists those claims
  for (const s of STORIES) { s.outlet.hasPage = true; if (s.author) s.author.hasPage = true; for (const r of s.roles) r.system.hasPage = true; }
  for (const l of LINKS) { l.from.hasPage = true; l.to.hasPage = true; }
  for (const e of EVENTS) e.actor.hasPage = true;
  for (const m of MEMBERS) { m.member.hasPage = true; m.parent.hasPage = true; }
  DOCS = new Map(keep(docs?.docs ?? [], (d) => [sys(d.s, `document ${d.s}`), { schema: d.schema, doc: d.doc }] as const));
  for (const s of DOCS.keys()) s.hasPage = true;
  SECTIONS = docs?.sections ?? [];
  SYSTEMS = [...byId.values()].filter((s) => s.hasPage).sort((a, b) => a.name.en.localeCompare(b.name.en));
  // The day a system last appeared in the news: its stories as outlet, writer, a named part or a claim's subject.
  STORY_SYSTEMS = new Map();
  for (const st of STORIES) for (const s of new Set([st.outlet, st.author, ...st.roles.map((r) => r.system), ...st.claims.flatMap((c) => [c.system, c.about])])) {
    if (!s) continue;
    STORY_SYSTEMS.set(s, [...(STORY_SYSTEMS.get(s) ?? []), st]);
    if (st.date && (!s.seen || st.date > s.seen)) s.seen = st.date;
  }
  {
    const seen = new Set<string>();
    for (const s of SYSTEMS) { if (!s.slug || seen.has(s.slug)) bad.push(`system ${s.id}: slug "${s.slug}" is empty or used twice`); seen.add(s.slug); }
  }
  // Backed, opposed, criticized, funded: the links, plus an action aimed at another system that no link already records.
  // Only the actions the web has a line pattern and a sentence for (design/specs/rvp-news.md): any other action aimed at a
  // system (an appointment) reads in the actor's timeline and is not a tie until the Designer gives it a pattern.
  RELATIONS = [...LINKS, ...EVENTS.filter((e) => e.target && TIE_ACTIONS.includes(e.type) && !LINKS.some((l) => l.from === e.actor && l.to === e.target && l.claim === e.claim))
    .map((e) => ({ from: e.actor, to: e.target as System, type: e.type, on: e.on as string | null, claim: e.claim, end: null }))];
  const RECORDED: Tie[] = [...RELATIONS.map((l) => ({ from: l.from, to: l.to, type: l.type, story: l.claim.story, end: l.end })), ...MEMBERS.map((m) => ({ from: m.member, to: m.parent, type: m.kind, story: m.story, end: m.end }))];
  TIES = once(RECORDED.filter((t) => !former(t)));
  FORMER = once(RECORDED.filter((t) => former(t)));
  DEGREE = new Map<System, number>(SYSTEMS.map((s) => [s, new Set(TIES.filter((t) => t.from === s || t.to === s).map((t) => other(t, s))).size]));
  if (strict && bad.length) throw new Error(`RVP news: ${bad.join("; ")}`);
  return bad;
}

/** Only published or wrote stories: nothing recorded about it and no part in a story ("Outlets and writers" on the index). */
export const onlySource = (s: System) => ![...claimById.values()].some((c) => c.system === s || c.about === s) && !STORIES.some((t) => t.roles.some((r) => r.system === s))
  && !LINKS.some((l) => l.from === s || l.to === s) && !EVENTS.some((e) => e.actor === s) && !MEMBERS.some((m) => m.member === s || m.parent === s);
/** The kind a system is listed and drawn as: an outlet or writer with nothing else recorded is a "source". */
export const groupOf = (s: System) => (onlySource(s) ? "source" : s.kind === "state" || s.kind === "country" ? "place" : ["person", "party", "organization", "group"].includes(s.kind) ? s.kind : "other");

const TIE_ACTIONS = ["criticizes", "funds"];
const once = (ties: Tie[]) => ties.filter((t, i, all) => all.findIndex((x) => x.from === t.from && x.to === t.to && x.type === t.type) === i);
const other = (t: Tie, s: System) => (t.from === s ? t.to : t.from);
export const degree = (s: System) => DEGREE.get(s) ?? 0;

export type SystemSort = "power" | "mine" | "recent" | "az";
/** Ranked systems first by the feed's power order, then the rest by the day they last made the news. Never exposes the number. */
export const byPower = (lang: Lang) => (a: System, b: System) =>
  (a.power === null ? 1 : 0) - (b.power === null ? 1 : 0) || (a.power ?? 0) - (b.power ?? 0) || recent(a, b) || a.name[lang].localeCompare(b.name[lang], lang);
/** The stories a system is in (as outlet, writer, a named part or a claim's subject). */
export const storiesOf = (s: System) => STORY_SYSTEMS.get(s) ?? [];
/** Something is known beyond a seat: a story, a claim, a document or a rank. A placeholder member has none (Batch 31: kept out of the default systems view, found by search). */
export const known = (s: System) => storiesOf(s).length > 0 || DOCS.has(s) || s.power !== null || OWNERS.has(s);
const recent = (a: System, b: System) => (a.seen && b.seen ? b.seen.localeCompare(a.seen) : a.seen ? -1 : b.seen ? 1 : 0);
/** A systems list in the visitor's chosen order. "mine" ranks by the stories each system is in against the person's test values, and falls back to power. */
export function sortSystems(list: System[], mode: SystemSort, lang: Lang, scores: Record<string, number> | null): System[] {
  const pw = byPower(lang);
  if (mode === "az") return [...list].sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
  if (mode === "recent") return [...list].sort((a, b) => recent(a, b) || pw(a, b));
  if (mode === "mine" && scores && FACET_TERMS.length) {
    const m = new Map(list.map((s) => [s, (STORY_SYSTEMS.get(s) ?? []).reduce((n, st) => n + match(st.terms, scores, FACET_TERMS), 0)]));
    return [...list].sort((a, b) => (m.get(b) ?? 0) - (m.get(a) ?? 0) || pw(a, b));
  }
  return [...list].sort(pw);
}

/**
 * Who a system is connected to: its drawn ties grouped by the other system (power order, each row's ended ties after its
 * current ones), then the systems it has only ended ties with (power order), then the ones it only shares a story with (most shared first).
 */
export function connections(s: System, lang: Lang) {
  const az = byPower(lang);
  const mine = [...TIES, ...FORMER].filter((t) => t.from === s || t.to === s);
  const rows = (ties: Tie[]) => [...new Set(ties.map((t) => other(t, s)))].sort(az).map((o) => ({ other: o, ties: mine.filter((t) => other(t, s) === o) }));
  const drawn = rows(mine.filter((t) => !former(t))), past = rows(mine).filter((r) => !drawn.some((d) => d.other === r.other));
  const count = new Map<System, number>();
  for (const t of STORIES) if (t.roles.some((r) => r.system === s)) for (const o of new Set(t.roles.map((r) => r.system))) if (o !== s && !mine.some((m) => other(m, s) === o)) count.set(o, (count.get(o) ?? 0) + 1);
  return { drawn, former: past, shared: [...count].map(([o, n]) => ({ other: o, n })).sort((a, b) => b.n - a.n || az(a.other, b.other)) };
}
/**
 * "Who belongs where" (design/specs/rvp-news.md): each body with its members by party, then each party's members who are in no body here.
 * A former member is in no party row and in no body: each card lists its own in `former`, in power order, and a card with only those still shows.
 */
export function belong(lang: Lang) {
  const az = byPower(lang);
  const members = (p: System) => [...new Set(MEMBERS.filter((m) => m.parent === p && m.kind === "member" && !former(m)).map((m) => m.member))].sort(az);
  const was = (p: System) => MEMBERS.filter((m) => m.parent === p && m.kind === "member" && former(m)).map((m) => ({ member: m.member, end: m.end as string })).sort((a, b) => az(a.member, b.member));
  // What it is part of now; failing that, what it was part of, with the day that ended.
  const partOf = (s: System) => { const of = MEMBERS.filter((m) => m.member === s && m.kind === "part_of"), m = of.find((x) => !former(x)) ?? of[0]; return { partOf: m?.parent ?? null, partOfEnd: m && former(m) ? m.end : null }; };
  const parents = [...new Set(MEMBERS.filter((m) => m.kind === "member").map((m) => m.parent))].sort(az);
  const parties = parents.filter((p) => p.kind === "party"), bodies = parents.filter((p) => p.kind !== "party"), inBody = new Set(bodies.flatMap(members));
  return [
    ...bodies.map((b) => ({ group: b, ...partOf(b), former: was(b), rows: [...parties.map((p) => ({ party: p as System | null, members: members(b).filter((s) => members(p).includes(s)) })),
      { party: null, members: members(b).filter((s) => !parties.some((p) => members(p).includes(s))) }].filter((r) => r.members.length) })),
    ...parties.map((p) => ({ group: p, ...partOf(p), former: was(p), rows: [{ party: p as System | null, members: members(p).filter((s) => !inBody.has(s)) }].filter((r) => r.members.length) })),
  ].filter((g) => g.rows.length || g.former.length);
}
/** A member's roles in one body, highest first (the feed's order). */
export const rolesIn = (member: System, parent: System) => MEMBERS.find((m) => m.member === member && m.parent === parent && m.kind === "member")?.roles ?? [];
export const systemBySlug = (slug: string) => SYSTEMS.find((s) => s.slug === slug) ?? null;
const byDate = <T extends { on: string | null }>(xs: T[]) => [...xs].sort((a, b) => (a.on && b.on ? a.on.localeCompare(b.on) : a.on ? -1 : b.on ? 1 : 0));

/** Everything recorded about one system, in the order the page reads. Empty lists mean the section is left out. */
export function profile(s: System) {
  const own = [...claimById.values()].filter((c) => c.system === s);
  return {
    system: s,
    resources: own.filter((c) => c.cat === "resource"),
    processes: ABILITIES.filter((a) => a.system === s),
    said: byDate(PAIRS.filter((p) => p.system === s && p.kind === "stated")),
    shown: byDate(PAIRS.filter((p) => p.system === s && p.kind === "revealed")),
    gap: GAPS.get(s.id) ?? null,
    timeline: byDate(EVENTS.filter((e) => e.actor === s)),
    links: byDate(RELATIONS.filter((l) => (l.from === s || l.to === s) && !former(l))),
    formerLinks: byDate(RELATIONS.filter((l) => (l.from === s || l.to === s) && former(l))),
    ownWords: byDate(own.filter((c) => c.speaker === s)),
    stories: STORIES.filter((t) => t.outlet === s || t.author === s || t.roles.some((r) => r.system === s)),
  };
}

/** The RVP System site build (rvp.squared.pro, docs/adr/0005): the news pages alone, at the root of their own host. */
export const BASE: Record<Lang, string> = { en: "/", es: "/es/" }; // rvp.squared.pro only (docs/adr/0007)
export const newsUrl = (lang: Lang, page = "") => `${BASE[lang]}${page ? `${page}/` : ""}`;
/** One built page serves every system (docs/adr/0006), so a system added to the database has its page at once. */
export const systemUrl = (lang: Lang, s: System) => `${newsUrl(lang, "systems")}?s=${s.slug}`;

/** A story's address: one built page serves every story (docs/adr/0006), like systems. */
export const storyUrl = (lang: Lang, h: Hub) => `${newsUrl(lang, "story")}?id=${h.id}`;
export const hubOf = (t: Story) => HUB_OF.get(t) as Hub;
/** A story's lead picture: the largest one among its sources (Batch 30), with the source it came from for the credit. */
export const hubPic = (h: Hub): { pic: Pic; from: Story } | null =>
  h.sources.filter((t) => t.pic).map((t) => ({ pic: t.pic as Pic, from: t })).sort((a, b) => (b.pic.w ?? 0) * (b.pic.h ?? 0) - (a.pic.w ?? 0) * (a.pic.h ?? 0))[0] ?? null;
export const hubById = (id: string) => HUBS.find((h) => h.id === id) ?? null;
/** A headline without the outlet's tail (", Reuters reports", ", per AP", ", informa EFE"), so it reads as the story's, not one outlet's. */
export const plain = (h: string) => h.replace(/,\s*(per [^,]+|informa [^,]+|según [^,]+|[^,]+ reports?)$/i, "").trim();
/**
 * What one story's page reads: who took part (across all its articles), what happened, the values it showed, and its facts.
 * A fact said the same way by several articles is listed once with each of them as its sources; differing wordings each stand.
 */
export function hubProfile(h: Hub) {
  const inHub = (c: Claim) => h.sources.includes(c.story), roles = new Map<Role, System[]>();
  for (const t of h.sources) for (const r of t.roles) if (!roles.get(r.role)?.includes(r.system)) roles.set(r.role, [...(roles.get(r.role) ?? []), r.system]);
  const facts = new Map<string, { claim: Claim; sources: Story[] }>();
  for (const t of h.sources) for (const c of t.claims) {
    const k = c.text.en.trim().toLowerCase(), f = facts.get(k);
    if (!f) facts.set(k, { claim: c, sources: [t] }); else if (!f.sources.includes(t)) f.sources.push(t);
  }
  return { hub: h, roles, events: byDate(EVENTS.filter((e) => inHub(e.claim))), pairs: byDate(PAIRS.filter((p) => inHub(p.claim))), facts: [...facts.values()] };
}

/** A system's structured document, if it has one, and a system a document names (by its 8-character id). */
export const docOf = (s: System) => DOCS.get(s) ?? null;
export const systemById = (id: string) => BY_ID.get(id) ?? null;
/** The relationship of `a` to `b` (from a's side: a coerces b), or null when no interaction is counted. */
export const relOf = (a: System, b: System) => RELS.get(`${a.id}|${b.id}`) ?? null;
/** The color family of a label: one hue each for cooperation, conflict and coercion (both directions), grey otherwise. */
export const relClass = (l: RelLabel) => (l === "cooperates_with" ? "coop" : l === "conflicts_with" ? "conflict" : l === "coerces" || l === "is_coerced_by" ? "coerce" : "neutral");
/**
 * The fields to show, in the fixed section order and by priority within each: every field the schema has on the page
 * (an empty one reads "not found"), or, with `limit`, only the top `limit` fields that have a value (a card).
 */
export function fields(d: Doc, limit?: number) {
  const order = (k: string) => { const i = SECTIONS.findIndex((x) => x.key === k); return i < 0 ? 99 : i; };
  let list = Object.entries(d.schema.properties).map(([key, f]) => ({ key, f, value: d.doc[key] ?? null })).sort((a, b) => a.f["x-priority"] - b.f["x-priority"]);
  if (limit !== undefined) list = list.filter((x) => x.value).slice(0, limit);
  return list.sort((a, b) => order(a.f["x-section"]) - order(b.f["x-section"]) || a.f["x-priority"] - b.f["x-priority"]);
}

/** The system page's sections in the order the built page knows (Batch 32): the six standard ones, then the rest. */
export const PAGE_SECTIONS = ["glance", "rank", "values", "connections", "timeline", "news", "details", "resources", "processes", "backed", "own_words"] as const;
export type PageSection = (typeof PAGE_SECTIONS)[number];
/**
 * A system's section order: the layout of its most specific schema that has one, else the root `system` layout, else the
 * built-in order. Keys the page doesn't know are dropped; sections a layout leaves out follow in the built-in order, so only `hidden` hides.
 */
export function layoutFor(s: System): PageSection[] {
  const chain = docOf(s)?.schema.chain ?? [], key = [...chain].reverse().find((k) => LAYOUTS[k]) ?? "system", l = LAYOUTS[key];
  const listed = (l?.sections ?? []).filter((k): k is PageSection => (PAGE_SECTIONS as readonly string[]).includes(k)), hidden = l?.hidden ?? [];
  return [...new Set([...listed, ...PAGE_SECTIONS])].filter((k) => !hidden.includes(k));
}
