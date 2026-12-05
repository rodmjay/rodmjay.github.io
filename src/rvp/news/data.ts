// RVP System news: the stories the RPV classifier has read and a profile of each system in them (a system is a person,
// organization, party or place; Rod 12/3: "news site ... with page for each system"). Build time only, no browser code.
// db.json is a hand export of the classifier database (English, as stored); words.json holds our headlines, display
// names and the Spanish. Anything without its Spanish, or pointing at an id that isn't there, fails the build.
// shortcut: a committed snapshot, re-exported by hand; move to a build-time feed (an Edge Function over curated views,
// through DBA and Security) once the classifier ingests on its own.
import dbJson from "./db.json" with { type: "json" };
import nextJson from "./db.next.json" with { type: "json" };
import wordsNextJson from "./words.next.json" with { type: "json" };
import wordsJson from "./words.json" with { type: "json" };

export type Lang = "en" | "es";
export type Text = { en: string; es: string };
export type Role = "principal" | "stakeholder" | "commentator" | "context";
export type System = { id: string; slug: string; name: Text; kind: string; qid: string | null; hasPage: boolean; article: { en?: string; es?: string }; plural: boolean };
export type Story = { id: string; url: string; date: string | null; title: Text; outlet: System; author: System | null; roles: { system: System; role: Role }[]; claims: Claim[] };
export type Claim = { id: string; system: System; about: System | null; cat: string; link: string | null; attr: string; text: Text; quote: string | null; speaker: System | null; story: Story; on: string | null };
export type Pair = { system: System; winner: Text; loser: Text; kind: "stated" | "revealed"; event: Text | null; on: string | null; claim: Claim };
export type Event = { actor: System; type: string; target: System | null; what: Text | null; on: string; claim: Claim };
export type Link = { from: System; to: System; type: string; on: string | null; claim: Claim; end: string | null };
/** A tie the web draws as a line: a recorded relation with a claim behind it, or a membership with a source. `end` is the day it ended, where one is recorded. */
export type Tie = { from: System; to: System; type: string; story: Story; end: string | null };
export type Gap = { held: number; reversed: number; untested: number; enough: boolean };

type Words = { headlines: Record<string, Text>; names: Record<string, Text>; articles: Record<string, { en?: string; es?: string }>; plural: string[]; ownWords: Record<string, string>; claims: Record<string, string>; phrases: Record<string, string> };
// db.json and words.json are what is public (Security pins both for production). db.next.json and words.next.json are the next batch, read only where RVP_NEWS_STAGED=1 (staging and checks):
// it becomes public by being copied over db.json and words.json, on its own yes and a new pin (docs: design/specs/rvp-news.md, DECISIONS 12/4).
export const STAGED = process.env.RVP_NEWS_STAGED === "1";
const db = (STAGED ? nextJson : dbJson) as typeof nextJson, words = (STAGED ? wordsNextJson : wordsJson) as unknown as Words;
const bad: string[] = [];
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const es = (en: string | null): Text | null => {
  if (en == null) return null;
  const t = words.phrases[en];
  if (!t?.trim()) bad.push(`no Spanish for "${en}"`);
  return { en, es: t ?? en };
};

// The build day (UTC). A tie that ended on or before it is former: no web draws it, nothing counts it, and the pages of
// both systems say it in the past tense. One that ends later is still current (design/specs/rvp-news.md "Former ties").
const TODAY = new Date().toISOString().slice(0, 10);
export const former = (t: { end: string | null }) => t.end !== null && t.end <= TODAY;
// shortcut: an end is a full day and its sentence is singular; a year- or month-only end ("hasta {date}") or an ended
// tie from a plural name needs its wording from Designer first, so either one fails the build.
const ended = (end: string | undefined, from: System, where: string) => {
  if (end === undefined) return null;
  if (!/^\d{4}-\d\d-\d\d$/.test(end) || from.plural) bad.push(`${where}: the end "${end}" isn't a full date, or ${from.id} is a plural name (no sentence for it yet)`);
  return end;
};

const byId = new Map<string, System>();
for (const s of db.systems) {
  const name = words.names[s.id] ?? { en: s.name, es: s.name };
  byId.set(s.id, { id: s.id, slug: slugify(name.en), name, kind: s.kind, qid: s.qid, hasPage: false, article: words.articles[s.id] ?? {}, plural: words.plural.includes(s.id) });
}
const sys = (id: string | null, where: string): System => {
  const s = id ? byId.get(id) : undefined;
  if (!s) { bad.push(`${where}: unknown system ${id}`); return { id: String(id), slug: "", name: { en: "", es: "" }, kind: "", qid: null, hasPage: false, article: {}, plural: false }; }
  return s;
};

const storyById = new Map<string, Story>();
for (const o of db.sources) {
  const title = words.headlines[o.id];
  if (!title?.en?.trim() || !title?.es?.trim()) bad.push(`story ${o.id}: no headline in both languages`);
  if (!/^https:\/\//.test(o.url)) bad.push(`story ${o.id}: the link must be https`);
  storyById.set(o.id, { id: o.id, url: o.url, date: o.date, title: title ?? { en: "", es: "" }, outlet: sys(o.outlet, `story ${o.id} outlet`),
    author: o.author ? sys(o.author, `story ${o.id} author`) : null, roles: o.roles.map((r) => ({ system: sys(r.s, `story ${o.id} role`), role: r.r as Role })), claims: [] });
}

const claimById = new Map<string, Claim>();
for (const c of db.claims) {
  const story = storyById.get(c.src), esText = words.claims[c.id];
  if (!story) { bad.push(`claim ${c.id}: unknown source ${c.src}`); continue; }
  if (!esText?.trim()) bad.push(`claim ${c.id}: no Spanish`);
  // A quote is shown only when it is the system's own words (words.json ownWords), never a line of the outlet's prose.
  const speaker = words.ownWords[c.id] ? sys(words.ownWords[c.id], `ownWords ${c.id}`) : null;
  if (speaker && !c.quote) bad.push(`ownWords ${c.id}: the claim has no quote`);
  // The repo is public: a quote that no page shows stays out of the snapshot (Security 12/3).
  if (c.quote && !speaker) bad.push(`claim ${c.id}: its quote isn't listed in ownWords, so strip it from db.json`);
  const claim: Claim = { id: c.id, system: sys(c.s, `claim ${c.id}`), about: c.o ? sys(c.o, `claim ${c.id} object`) : null, cat: c.cat, link: (c as { link?: string }).link ?? null, attr: c.attr,
    text: { en: c.text, es: esText ?? c.text }, quote: speaker ? c.quote : null, speaker, story, on: c.on };
  claimById.set(c.id, claim);
  story.claims.push(claim);
}
const claim = (id: string, where: string): Claim => {
  const c = claimById.get(id);
  if (!c) bad.push(`${where}: unknown claim ${id}`);
  return c as Claim;
};

const PAIRS: Pair[] = db.pairs.map((p) => ({ system: sys(p.s, "pair"), winner: es(p.w)!, loser: es(p.l)!, kind: p.kind as Pair["kind"], event: es(p.ev), on: p.on, claim: claim(p.c, "pair") }));
const EVENTS: Event[] = db.events.map((e) => ({ actor: sys(e.a, "event"), type: e.type, target: e.t ? sys(e.t, "event target") : null, what: es(e.tt), on: e.on, claim: claim(e.c, "event") }));
const LINKS: Link[] = db.links.map((l) => ({ from: sys(l.f, "link"), to: sys(l.to, "link"), type: l.type, on: l.on, claim: claim(l.c, "link"), end: ended(l.end, sys(l.f, "link"), `link ${l.c}`) }));
const ABILITIES = db.abilities.map((a) => ({ system: sys(a.s, "ability"), ladder: a.ladder, rung: a.rung, label: es(a.label)!, claim: claim(a.c, "ability") }));
const story = (id: string, where: string): Story => {
  const t = storyById.get(id);
  if (!t) bad.push(`${where}: unknown source ${id}`);
  return t as Story;
};
// Memberships are in the snapshot only when a source backs them (rpv/export/site-snapshot.sql).
const MEMBERS = db.members.map((m) => ({ member: sys(m.m, "member"), parent: sys(m.p, "member of"), kind: m.kind, story: story(m.src, "membership"), end: ended(m.end, sys(m.m, "member"), `membership ${m.m} in ${m.p}`) }));
const GAPS = new Map(db.gaps.map((g) => [g.s, { held: g.held, reversed: g.reversed, untested: g.untested, enough: g.enough } as Gap]));

/** Stories, newest first; the ones with no recorded date go last, in the export's order. */
export const STORIES: Story[] = [...storyById.values()].sort((a, b) => (a.date && b.date ? b.date.localeCompare(a.date) : a.date ? -1 : b.date ? 1 : 0));

// A system gets a page when something is recorded about it (a claim, a part in a story, a link, an action) or it
// published or wrote a story (design/specs/rvp-news.md). The untouched ones (the 50 states) have none.
for (const c of claimById.values()) { c.system.hasPage = true; if (c.about) c.about.hasPage = true; }
for (const s of STORIES) { s.outlet.hasPage = true; if (s.author) s.author.hasPage = true; for (const r of s.roles) r.system.hasPage = true; }
for (const l of LINKS) { l.from.hasPage = true; l.to.hasPage = true; }
for (const e of EVENTS) e.actor.hasPage = true;
for (const m of MEMBERS) { m.member.hasPage = true; m.parent.hasPage = true; }
export const SYSTEMS: System[] = [...byId.values()].filter((s) => s.hasPage).sort((a, b) => a.name.en.localeCompare(b.name.en));
{
  const seen = new Set<string>();
  for (const s of SYSTEMS) { if (!s.slug || seen.has(s.slug)) bad.push(`system ${s.id}: slug "${s.slug}" is empty or used twice`); seen.add(s.slug); }
}
if (bad.length) throw new Error(`RVP news: ${bad.join("; ")}`);

/** Only published or wrote stories: nothing recorded about it and no part in a story ("Outlets and writers" on the index). */
export const onlySource = (s: System) => ![...claimById.values()].some((c) => c.system === s || c.about === s) && !STORIES.some((t) => t.roles.some((r) => r.system === s))
  && !LINKS.some((l) => l.from === s || l.to === s) && !EVENTS.some((e) => e.actor === s) && !MEMBERS.some((m) => m.member === s || m.parent === s);
/** The kind a system is listed and drawn as: an outlet or writer with nothing else recorded is a "source". */
export const groupOf = (s: System) => (onlySource(s) ? "source" : s.kind === "state" || s.kind === "country" ? "place" : ["person", "party", "organization", "group"].includes(s.kind) ? s.kind : "other");

// Backed, opposed, criticized, funded: the links, plus an action aimed at another system that no link already records.
// Only the actions the web has a line pattern and a sentence for (design/specs/rvp-news.md): any other action aimed at a
// system (an appointment) reads in the actor's timeline and is not a tie until the Designer gives it a pattern.
const TIE_ACTIONS = ["criticizes", "funds"];
const RELATIONS: Link[] = [...LINKS, ...EVENTS.filter((e) => e.target && TIE_ACTIONS.includes(e.type) && !LINKS.some((l) => l.from === e.actor && l.to === e.target && l.claim === e.claim))
  .map((e) => ({ from: e.actor, to: e.target as System, type: e.type, on: e.on as string | null, claim: e.claim, end: null }))];
const RECORDED: Tie[] = [...RELATIONS.map((l) => ({ from: l.from, to: l.to, type: l.type, story: l.claim.story, end: l.end })), ...MEMBERS.map((m) => ({ from: m.member, to: m.parent, type: m.kind, story: m.story, end: m.end }))];
const once = (ties: Tie[]) => ties.filter((t, i, all) => all.findIndex((x) => x.from === t.from && x.to === t.to && x.type === t.type) === i);
/** Every drawn tie, once per pair, direction and kind: current ones only. Appearing in the same story is not one (design/specs/rvp-news.md). */
export const TIES: Tie[] = once(RECORDED.filter((t) => !former(t)));
/** The ties that have ended: never drawn or counted, read as past sentences on both systems' pages. */
export const FORMER: Tie[] = once(RECORDED.filter((t) => former(t)));
const other = (t: Tie, s: System) => (t.from === s ? t.to : t.from);
const DEGREE = new Map<System, number>(SYSTEMS.map((s) => [s, new Set(TIES.filter((t) => t.from === s || t.to === s).map((t) => other(t, s))).size]));
export const degree = (s: System) => DEGREE.get(s) ?? 0;

/**
 * Who a system is connected to: its drawn ties grouped by the other system (A to Z, each row's ended ties after its
 * current ones), then the systems it has only ended ties with (A to Z), then the ones it only shares a story with (most shared first).
 */
export function connections(s: System, lang: Lang) {
  const az = (a: System, b: System) => a.name[lang].localeCompare(b.name[lang], lang);
  const mine = [...TIES, ...FORMER].filter((t) => t.from === s || t.to === s);
  const rows = (ties: Tie[]) => [...new Set(ties.map((t) => other(t, s)))].sort(az).map((o) => ({ other: o, ties: mine.filter((t) => other(t, s) === o) }));
  const drawn = rows(mine.filter((t) => !former(t))), past = rows(mine).filter((r) => !drawn.some((d) => d.other === r.other));
  const count = new Map<System, number>();
  for (const t of STORIES) if (t.roles.some((r) => r.system === s)) for (const o of new Set(t.roles.map((r) => r.system))) if (o !== s && !mine.some((m) => other(m, s) === o)) count.set(o, (count.get(o) ?? 0) + 1);
  return { drawn, former: past, shared: [...count].map(([o, n]) => ({ other: o, n })).sort((a, b) => b.n - a.n || az(a.other, b.other)) };
}
/**
 * "Who belongs where" (design/specs/rvp-news.md): each body with its members by party, then each party's members who are in no body here.
 * A former member is in no party row and in no body: each card lists its own in `former`, A to Z, and a card with only those still shows.
 */
export function belong(lang: Lang) {
  const az = (a: System, b: System) => a.name[lang].localeCompare(b.name[lang], lang);
  const members = (p: System) => MEMBERS.filter((m) => m.parent === p && m.kind === "member" && !former(m)).map((m) => m.member).sort(az);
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
export const RVP_SITE = process.env.RVP_SITE === "1";
export const BASE: Record<Lang, string> = RVP_SITE ? { en: "/", es: "/es/" } : { en: "/rvp/", es: "/es/rvp/" };
export const newsUrl = (lang: Lang, page = "") => `${BASE[lang]}${page ? `${page}/` : ""}`;
export const systemUrl = (lang: Lang, s: System) => newsUrl(lang, `systems/${s.slug}`);
/** Built only where RVP_NEWS_ON=1 (staging and pull-request checks). Production waits for the reviews and Rod's yes. */
export const RVP_NEWS_ON = process.env.RVP_NEWS_ON === "1";
