// The RVP System news data (src/rvp/news): `node --test tests/rvp-news.test.ts`. The pages read a live feed
// (docs/adr/0006); here load() reads tests/fixtures/rvp-feed.json, a feed as of 2026-12-05, strictly (every id resolves,
// every phrase has its Spanish), and these pin what the pages rely on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FORMER, HUBS, STORIES, SYSTEMS, TIES, belong, hubById, hubOf, hubPic, hubProfile, plain, byPower, connections, sortSystems, degree, docOf, fields, former, systemBySlug, load, layoutFor, PAGE_SECTIONS, onlySource, profile, relClass, relOf, type Feed } from "../src/rvp/news/data.ts";
import { check, star, tabOrder } from "../src/rvp/news/weblayout.ts";

const feed: Feed = JSON.parse(readFileSync(new URL("./fixtures/rvp-feed.json", import.meta.url), "utf8"));
load(feed, true);

test("stories are newest first, undated last, each with a headline in both languages", () => {
  const dates = STORIES.map((s) => s.date);
  const dated = dates.filter(Boolean) as string[];
  assert.deepEqual(dated, [...dated].sort().reverse());
  assert.ok(dates.indexOf(null) === -1 || dates.slice(dates.indexOf(null)).every((d) => d === null));
  for (const s of STORIES) assert.ok(s.title.en && s.title.es && s.title.en !== s.title.es, s.id);
});

test("a writer is listed only as a source; every page has something to show", () => {
  assert.ok(onlySource(systemBySlug("jeanne-kuang")!) && !onlySource(systemBySlug("natural-resources-defense-council")!));
  for (const s of SYSTEMS) {
    const p = profile(s);
    const n = p.resources.length + p.processes.length + p.said.length + p.shown.length + p.timeline.length + p.links.length + p.stories.length + connections(s, "en").drawn.length + (docOf(s) ? 1 : 0);
    assert.ok(n > 0, s.slug);
  }
});

test("a quote is shown only as the speaker's own words", () => {
  for (const s of SYSTEMS) for (const c of profile(s).ownWords) assert.ok(c.quote && c.speaker === s);
  for (const t of STORIES) for (const c of t.claims) assert.equal(Boolean(c.quote), Boolean(c.speaker), c.id);
});

test("the full profile reads as recorded", () => {
  const p = profile(systemBySlug("gavin-newsom")!);
  assert.deepEqual([p.resources.length, p.processes.length, p.said.length, p.shown.length, p.timeline.length, p.links.length, p.ownWords.length], [2, 1, 7, 6, 8, 23, 10]);
  assert.equal(p.gap?.enough, false);
});

test("connections: a drawn tie is a recorded relation or a sourced membership; sharing a story is listed apart", () => {
  const newsom = systemBySlug("gavin-newsom")!, c = connections(newsom, "en");
  assert.equal(c.drawn.length, degree(newsom));
  // The 12/5 batch records Newsom criticizing his own party (2025-12-10), so that pair has two drawn ties.
  assert.deepEqual(c.drawn.find((d) => d.other.slug === "democratic-party")?.ties.map((t) => t.type), ["criticizes", "member"]);
  assert.deepEqual(c.drawn.map((d) => d.other.name.en), c.drawn.map((d) => d.other).sort(byPower("en")).map((o) => o.name.en));
  // Power order: ranked systems first by rank (Democratic Party is 3rd), then by recent news.
  assert.equal(c.drawn[0].other.slug, "democratic-party");
  assert.ok(c.shared.length > 0 && c.shared.every((x) => !c.drawn.some((d) => d.other === x.other)) && c.shared[0].n >= c.shared[c.shared.length - 1].n);
  for (const t of TIES) assert.ok(t.from !== t.to && t.story.url.startsWith("https://"), `${t.from.slug} ${t.type} ${t.to.slug}`);
  // A writer with no tie and no part in a story has no Connections section at all.
  const kuang = connections(systemBySlug("jeanne-kuang")!, "en");
  assert.equal(kuang.drawn.length + kuang.shared.length, 0);
});

// design/specs/rvp-news.md "Layout must hold". star() throws on a drawing that breaks it, so building every one is the test.
test("the web: every drawing holds, in both languages", () => {
  for (const lang of ["en", "es"] as const) {
    for (const s of SYSTEMS) for (const wide of [false, true]) {
      const d = star(s, lang, wide);
      assert.equal(d === null, degree(s) === 0, s.slug);
      if (!d) continue;
      assert.deepEqual(check(d), []);
      assert.equal(d.nodes.length - 1 + d.left, degree(s));
      assert.ok(d.nodes.length - 1 <= (wide ? 14 : 8) && d.w === (wide ? 600 : 311));
      assert.equal(tabOrder(d)[0].s, s);
      assert.ok(d.lines.length >= d.nodes.length - 1 && d.lines.every((l) => l.from === s || l.to === s));
    }
  }
});

test("the web: a line under a node, two nodes over each other and a too-short line are all caught", () => {
  const d = star(systemBySlug("gavin-newsom")!, "en", true)!, [mid, a, b] = d.nodes;
  assert.ok(check({ ...d, nodes: [mid, a, { ...b, x: a.x + 4, y: a.y + 4 }], lines: [] }).some((m) => m.includes("covers")));
  assert.ok(check({ ...d, nodes: [mid, a, b], lines: [{ x1: a.x - 20, y1: a.y + 5, x2: a.x + a.w + 20, y2: a.y + 5, type: "allied", from: mid.s, to: b.s }] }).some((m) => m.includes("runs under")));
  assert.ok(check({ ...d, lines: [{ x1: 0, y1: 0, x2: 10, y2: 0, type: "allied", from: mid.s, to: a.s }] }).some((m) => m.includes("under 24px")));
});

test("who belongs where: bodies with members by party, then each party's members in no body; nobody is left out", () => {
  const groups = belong("en"), member = TIES.filter((t) => t.type === "member");
  // A card with only former members still shows (design/specs/rvp-news.md "Former ties").
  for (const g of groups) assert.ok((g.rows.length > 0 || g.former.length > 0) && g.rows.every((r) => r.members.length > 0), g.group.slug);
  // Every membership is readable in some card: under its body, or under its party when the member is in no body.
  for (const t of member) assert.ok(groups.some((g) => (g.group === t.to || g.rows.some((r) => r.party === t.to)) && g.rows.some((r) => r.members.includes(t.from))), `${t.from.slug} in ${t.to.slug}`);
  {
    const senate = groups.find((g) => g.group.slug === "california-state-senate")!;
    assert.equal(senate.partOf?.slug, "california-state-legislature");
    assert.deepEqual(senate.rows.map((r) => [r.party?.slug, r.members.map((m) => m.slug)]), [["democratic-party", ["monique-limon", "mike-mcguire"]], ["republican-party", ["brian-jones", "roger-niello"]]]);
    assert.ok(groups.find((g) => g.group.slug === "u-s-house-of-representatives")!.rows.some((r) => r.party === null && r.members.some((m) => m.slug === "kevin-kiley")));
  }
});

// design/specs/rvp-news.md "Former ties": a tie that ended on or before the build day is in no web, no count and no
// current list, and both systems' pages say it in the past tense.
test("former ties: not drawn, not counted, read as past on both systems' pages", () => {
  for (const t of TIES) assert.ok(!former(t), `${t.from.slug} ${t.type} ${t.to.slug}`);
  for (const s of SYSTEMS) assert.ok(profile(s).links.every((l) => !former(l)) && profile(s).formerLinks.every((l) => former(l)), s.slug);
  const [kirk, tpusa, carlson, fox, trump, newsom] = ["charlie-kirk", "turning-point-usa", "tucker-carlson", "fox-news", "donald-trump", "gavin-newsom"].map((slug) => systemBySlug(slug)!);
  const ended = [[kirk, tpusa, "member", "2025-09-10"], [carlson, fox, "member", "2023-04-24"], [kirk, trump, "allied", "2025-09-10"], [kirk, newsom, "opposed", "2025-09-10"]] as const;
  assert.deepEqual(FORMER.map((t) => [t.from, t.to, t.type, t.end]).sort(), [...ended].map((e) => [...e]).sort());
  for (const [a, b, type] of ended) {
    assert.ok(!TIES.some((t) => t.from === a && t.to === b && t.type === type));
    for (const [s, o] of [[a, b], [b, a]]) {
      // Listed on both pages, after any current tie with the same system, and not again under "In the same stories".
      const c = connections(s, "en"), row = [...c.drawn, ...c.former].find((d) => d.other === o)!;
      assert.deepEqual(row.ties.filter((t) => former(t)).map((t) => [t.from, t.to, t.type]), [[a, b, type]]);
      assert.deepEqual(row.ties.map((t) => former(t)), row.ties.map((t) => former(t)).sort());
      assert.ok(!c.shared.some((x) => x.other === o) && c.drawn.length === degree(s) && c.drawn.every((d) => d.ties.some((t) => !former(t))));
      for (const wide of [false, true]) for (const l of star(s, "en", wide)?.lines ?? []) assert.ok(!(l.from === a && l.to === b));
    }
  }
  // Kirk has only ended ties: no drawing, no count, three past rows in power order. Turning Point USA keeps its five current ones.
  const k = connections(kirk, "en");
  assert.deepEqual([degree(kirk), star(kirk, "en", true), k.drawn.length, k.former.map((d) => d.other.slug)], [0, null, 0, ["donald-trump", "gavin-newsom", "turning-point-usa"]]);
  assert.deepEqual(connections(tpusa, "en").drawn.map((d) => d.other.slug), ["donald-trump", "gavin-newsom", "andrew-kolvet", "candace-owens", "erika-kirk"]);
  // "Backed or opposed": the ended link is on both pages, after the current ones.
  assert.deepEqual([profile(kirk).links.length, profile(kirk).formerLinks.length, profile(trump).formerLinks.length], [0, 2, 1]);
  assert.deepEqual(profile(newsom).formerLinks.map((l) => [l.from, l.to, l.type, l.end]), [[kirk, newsom, "opposed", "2025-09-10"]]);
  // Who belongs where: a former member is in no row; it is listed last on its body's card, and a card with only former members still shows.
  const groups = belong("en"), card = (s: typeof kirk) => groups.find((g) => g.group === s)!;
  assert.ok(groups.every((g) => g.rows.every((r) => !r.members.includes(kirk) && !r.members.includes(carlson))));
  assert.deepEqual(card(tpusa).rows.map((r) => [r.party, r.members.map((m) => m.slug)]), [[null, ["andrew-kolvet", "erika-kirk"]]]);
  assert.deepEqual(card(tpusa).former, [{ member: kirk, end: "2025-09-10" }]);
  assert.deepEqual([card(fox).rows, card(fox).former], [[], [{ member: carlson, end: "2023-04-24" }]]);
});

// The day the page is read decides. The module is loaded again with the clock set: the day before Kirk's ties end they are all
// current; on the day they end they are former.
test("former ties: a tie that ends after the build day is still current; one that ends on it is former", async (t) => {
  for (const [day, current] of [["2025-09-09", true], ["2025-09-10", false]] as const) {
    t.mock.timers.enable({ apis: ["Date"], now: new Date(`${day}T12:00:00Z`) });
    const at = `../src/rvp/news/data.ts?built=${day}`, then: typeof import("../src/rvp/news/data.ts") = await import(at);
    then.load(feed, true);
    t.mock.timers.reset();
    const kirk = then.systemBySlug("charlie-kirk")!, tpusa = then.systemBySlug("turning-point-usa")!, mine = (list: typeof then.TIES) => list.filter((x) => x.from === kirk).map((x) => x.type).sort();
    assert.deepEqual([mine(then.TIES), mine(then.FORMER)], current ? [["allied", "member", "opposed"], []] : [[], ["allied", "member", "opposed"]], day);
    assert.deepEqual([then.degree(kirk), then.connections(tpusa, "en").drawn.some((d) => d.other === kirk), then.profile(kirk).links.length], current ? [3, true, 2] : [0, false, 0], day);
    assert.equal(then.belong("en").find((g) => g.group === tpusa)!.rows.some((r) => r.members.includes(kirk)), current, day);
    // Carlson left Fox News in 2023: former on either day.
    assert.deepEqual(then.FORMER.filter((x) => x.from === then.systemBySlug("tucker-carlson")).map((x) => x.end), ["2023-04-24"], day);
  }
});

test("every tie and every action has its words in both languages, so none prints as a bare pair of names", async () => {
  const dict = async (l: string) => (await import(`../i18n/${l}.json`, { with: { type: "json" } })).default.rvpNews;
  const types = new Set([...TIES, ...FORMER].map((x) => x.type)), actions = new Set(SYSTEMS.flatMap((s) => profile(s).timeline.map((e) => e.type)));
  for (const l of ["en", "es"]) {
    const w = await dict(l);
    for (const t of types) for (const k of ["link", "linkPlural", "linkWas"]) assert.ok(w[k][t], `${l} ${k}.${t}`);
    for (const a of actions) assert.ok(w.action[a], `${l} action.${a}`);
  }
});

// The browser can't fail a build, so a record it can't resolve is left out and reported, and the rest still reads.
test("a damaged feed: what can't be resolved is left out and reported; a strict read refuses it", () => {
  const bad: Feed = structuredClone(feed), [first, second] = bad.db.claims;
  first.src = "nope";                       // a claim whose story isn't in the feed
  delete bad.words.claims[second.id];       // a claim with no Spanish: shown in English
  bad.db.sources[1].url = "javascript:alert(1)"; // only https links are ever drawn
  bad.db.links[0].f = "nobody";             // a link from a system that isn't there
  try {
    assert.throws(() => load(bad, true), /RVP news: /);
    const said = load(bad);
    for (const why of [`claim ${first.id}: unknown source nope`, `claim ${second.id}: no Spanish`, `story ${bad.db.sources[1].id}: the link must be https`, "link: unknown system nobody"]) assert.ok(said.includes(why), why);
    assert.equal(STORIES.length, feed.db.sources.length - 1);
    assert.ok(STORIES.every((t) => t.url.startsWith("https://") && t.claims.every((c) => c.id !== first.id)));
    const kept = STORIES.flatMap((t) => t.claims).find((c) => c.id === second.id);
    if (kept) assert.equal(kept.text.es, kept.text.en);
    for (const s of SYSTEMS) for (const l of profile(s).links) assert.ok(l.from.slug && l.to.slug);
  } finally {
    assert.deepEqual(load(feed, true), []);
  }
});

test("a schema document renders every field on the page and only filled top fields on a card", () => {
  const senate = systemBySlug("u-s-senate")!, d = docOf(senate)!;
  assert.deepEqual(d.schema.chain, ["system", "organization", "legislative_body", "us_senate"]);
  assert.equal(fields(d).length, Object.keys(d.schema.properties).length);
  const card = fields(d, 3);
  assert.equal(card.length, 3);
  assert.ok(card.every((x) => x.value));
  // A system with only the base schema still gets its fields.
  const base = { schema: { ...d.schema, key: "system", chain: ["system"], properties: Object.fromEntries(Object.entries(d.schema.properties).filter(([, f]) => f["x-priority"] >= 100 || f["x-section"] === "identity")) }, doc: { name: { v: "X" } } };
  assert.ok(fields(base).length > 0 && fields(base, 3).every((x) => x.value));
});

test("every story lands in exactly one place section; nothing is hidden", async () => {
  const { sectionsFor, placesIn } = await import("../src/rvp/news/place.ts");
  const n = (p: Parameters<typeof sectionsFor>[1]) => { const s = sectionsFor(STORIES, p); return [s.local.length, s.state.length, s.country.length, s.other.length]; };
  assert.deepEqual(n(null), [0, 0, 4, STORIES.length - 4]);
  assert.deepEqual(n({ state: "US-CA", city: "" }), [0, 5, 4, STORIES.length - 9]);
  assert.deepEqual(n({ state: "US-CA", city: "Los Angeles" }), [2, 3, 4, STORIES.length - 9]);
  assert.deepEqual([...placesIn(STORIES).states].sort(), ["US-CA", "US-TX"]);
});

test("a system listed twice in one body fails the strict load (Batch 26: one row per system, roles aggregated)", () => {
  const twice: Feed = structuredClone(feed);
  twice.db.members.push({ ...twice.db.members[0] });
  assert.throws(() => load(twice, true), /listed twice/);
  load(feed, true);
});

// Rod 12/5: systems are never listed A to Z by default. Power first, unranked after by recent news; A to Z is a choice.
test("systems sort: power by default, unranked after by recent news, recent and A to Z on request", () => {
  const slugs = (m: "power" | "mine" | "recent" | "az") => sortSystems(SYSTEMS, m, "en", null).map((s) => s.slug);
  assert.deepEqual(slugs("power").slice(0, 3), ["donald-trump", "gavin-newsom", "democratic-party"]);
  const rest = sortSystems(SYSTEMS, "power", "en", null).slice(3);
  assert.ok(rest.every((s) => s.power === null));
  assert.ok(rest.every((s, i) => i === 0 || !rest[i - 1].seen || !s.seen || rest[i - 1].seen! >= s.seen));
  const az = sortSystems(SYSTEMS, "az", "en", null).map((s) => s.name.en);
  assert.deepEqual(az, [...az].sort((a, b) => a.localeCompare(b, "en")));
  const rec = sortSystems(SYSTEMS, "recent", "en", null).filter((s) => s.seen).map((s) => s.seen!);
  assert.deepEqual(rec, [...rec].sort().reverse());
  assert.deepEqual(slugs("mine"), slugs("power"));
});

test("stories (rpv 0030): an ungrouped article is its own story; a grouped one shares a page with notes to each article", () => {
  load(feed, true);
  assert.equal(HUBS.length, STORIES.length);
  assert.ok(STORIES.every((t) => hubOf(t).sources[0] === t));
  const [a, b] = STORIES.filter((t) => t.date).slice(0, 2);
  load({ ...feed, stories: { list: [{ id: a.id, sources: [a.id, b.id, "nope"] }], titles: { [a.id]: { en: "Hand title" } } } }, true);
  const h = hubById(a.id)!;
  assert.equal(HUBS.length, STORIES.length - 1);
  assert.equal(h.sources.length, 2);
  assert.equal(h.title.en, "Hand title");
  assert.equal(h.title.es, plain(h.sources[0].title.es));
  assert.ok(h.from! <= h.to!);
  const facts = hubProfile(h).facts;
  assert.equal(facts.length, new Set(h.sources.flatMap((t) => t.claims.map((c) => c.text.en.trim().toLowerCase()))).size);
  assert.equal(plain("Senate passes bill, Reuters reports"), "Senate passes bill");
  assert.equal(plain("El Senado aprueba, informa EFE"), "El Senado aprueba");
  load(feed, true);
});

test("pictures (Batch 30): https only, the story's largest source picture leads, a system gets its licensed one", () => {
  const h = HUBS.find((x) => x.sources.length > 1) ?? HUBS[0], [a, b] = h.sources, sys = SYSTEMS[0];
  const images = { sources: { [a.id]: { u: "https://a.example/s.jpg", w: 400, h: 300 }, ...(b ? { [b.id]: { u: "https://b.example/l.jpg", w: 1200, h: 675 } } : {}) },
    systems: { [sys.id]: { u: "https://upload.wikimedia.org/x.jpg", license: "Public domain" }, [SYSTEMS[1].id]: { u: "http://insecure.example/x.jpg" } } };
  load({ ...feed, images }, true);
  const h2 = hubById(h.id)!, lead = hubPic(h2)!;
  assert.equal(lead.pic.u, b ? "https://b.example/l.jpg" : "https://a.example/s.jpg");
  assert.equal(lead.from.outlet.id, (b ?? a).outlet.id);
  assert.equal(SYSTEMS.find((s) => s.id === sys.id)!.pic!.license, "Public domain");
  assert.equal(SYSTEMS.find((s) => s.id === SYSTEMS[1].id)!.pic, undefined, "an http picture is dropped");
  load(feed, true);
  assert.equal(hubPic(hubById(h.id)!), null);
});

test("Batch 31: search forgives accents and a typo, matches Spanish names and Wikidata ids; trending counts this week", async () => {
  const { score, matchSystem, trending, norm } = await import("../src/rvp/news/find.ts");
  assert.equal(norm("Gobernador de Califórnia"), "gobernador de california");
  assert.equal(score("gav", "Gavin Newsom"), 3);
  assert.equal(score("newsom", "Gavin Newsom"), 2);
  assert.equal(score("newsum", "Gavin Newsom"), 1);
  assert.equal(score("califronia", "State of California"), 1);
  assert.equal(score("xyz", "Gavin Newsom"), 0);
  assert.equal(score("ab", "Gavin Newsom"), 0); // under 4 letters: no typo allowed
  const withQid = SYSTEMS.find((s) => s.qid)!;
  assert.equal(matchSystem(withQid.qid!.toLowerCase(), withQid), 4);
  const es = SYSTEMS.find((s) => s.name.es !== s.name.en);
  if (es) assert.ok(matchSystem(es.name.es, es) >= 3);
  const latest = Math.max(...STORIES.filter((t) => t.date).map((t) => Date.parse(`${t.date}T00:00:00Z`)));
  const hot = trending(SYSTEMS, latest + 1);
  assert.ok(hot.length > 0 && hot.length <= SYSTEMS.length);
  assert.equal(trending(SYSTEMS, latest + 30 * 86_400_000).length, 0); // nothing this week a month later
});

test("page layout (rpv 0041): the feed's order wins, unknown keys drop, left-out sections follow, hidden ones go", () => {
  const s = SYSTEMS[0];
  assert.deepEqual(layoutFor(s), [...PAGE_SECTIONS], "no layouts in the feed: the built-in order");
  load({ ...feed, layouts: { system: { sections: ["news", "bogus", "glance"], hidden: ["rank"] } } }, true);
  const l = layoutFor(SYSTEMS[0]);
  assert.deepEqual(l.slice(0, 2), ["news", "glance"]);
  assert.ok(!l.includes("rank") && !l.includes("bogus" as never) && l.length === PAGE_SECTIONS.length - 1);
  load(feed, true);
});

test("relationships (rpv 0043, Batch 32 item G): read from each side, unknown labels dropped, one color family per label", () => {
  const [a, b, c] = SYSTEMS;
  assert.equal(relOf(a, b), null, "no relationships in the feed: no chip, no color");
  load({ ...feed, relationships: [
    { a: a.id, b: b.id, l: "coerces", n: 9, k: 7, since: "2026-03-01", last: "2026-11-30" },
    { a: b.id, b: a.id, l: "is_coerced_by", n: 9, k: 7, since: "2026-03-01", last: "2026-11-30" },
    { a: a.id, b: c.id, l: "frenemies" as never, n: 4, k: 2, since: null, last: null },
  ] }, true);
  assert.equal(relOf(a, b)?.l, "coerces");
  assert.equal(relOf(b, a)?.l, "is_coerced_by");
  assert.equal(relOf(a, c), null, "an unknown label is never guessed into a color");
  assert.equal(relClass("coerces"), relClass("is_coerced_by"));
  assert.deepEqual(["cooperates_with", "conflicts_with", "coerces", "mixed", "unclear"].map((l) => relClass(l as never)), ["coop", "conflict", "coerce", "neutral", "neutral"]);
  load(feed, true);
});
