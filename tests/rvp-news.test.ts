// The RVP System news data (src/rvp/news): `node --test tests/rvp-news.test.ts`. Loading the module runs its checks
// (every id resolves, every phrase has its Spanish); these pin what the pages rely on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMER, STAGED, STORIES, SYSTEMS, TIES, belong, connections, degree, former, systemBySlug, onlySource, profile } from "../src/rvp/news/data.ts";
import { check, claimTies, facing, hub, star, tabOrder, whole } from "../src/rvp/news/weblayout.ts";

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
    const n = p.resources.length + p.processes.length + p.said.length + p.shown.length + p.timeline.length + p.links.length + p.stories.length + connections(s, "en").drawn.length;
    assert.ok(n > 0, s.slug);
  }
});

test("a quote is shown only as the speaker's own words", () => {
  for (const s of SYSTEMS) for (const c of profile(s).ownWords) assert.ok(c.quote && c.speaker === s);
  for (const t of STORIES) for (const c of t.claims) assert.equal(Boolean(c.quote), Boolean(c.speaker), c.id);
});

test("the full profile reads as recorded", () => {
  const p = profile(systemBySlug("gavin-newsom")!);
  assert.deepEqual([p.resources.length, p.processes.length, p.said.length, p.shown.length, p.timeline.length, p.links.length, p.ownWords.length], STAGED ? [2, 1, 7, 6, 8, 23, 10] : [2, 1, 7, 6, 6, 9, 6]);
  assert.equal(p.gap?.enough, false);
});

test("connections: a drawn tie is a recorded relation or a sourced membership; sharing a story is listed apart", () => {
  const newsom = systemBySlug("gavin-newsom")!, c = connections(newsom, "en");
  assert.equal(c.drawn.length, degree(newsom));
  // The 12/5 batch records Newsom criticizing his own party (2025-12-10), so staged that pair has two drawn ties.
  assert.deepEqual(c.drawn.find((d) => d.other.slug === "democratic-party")?.ties.map((t) => t.type), STAGED ? ["criticizes", "member"] : ["member"]);
  assert.deepEqual(c.drawn.map((d) => d.other.name.en), c.drawn.map((d) => d.other.name.en).sort((a, b) => a.localeCompare(b)));
  assert.ok(c.shared.length > 0 && c.shared.every((x) => !c.drawn.some((d) => d.other === x.other)) && c.shared[0].n >= c.shared[c.shared.length - 1].n);
  for (const t of TIES) assert.ok(t.from !== t.to && t.story.url.startsWith("https://"), `${t.from.slug} ${t.type} ${t.to.slug}`);
  // A writer with no tie and no part in a story has no Connections section at all.
  const kuang = connections(systemBySlug("jeanne-kuang")!, "en");
  assert.equal(kuang.drawn.length + kuang.shared.length, 0);
});

// design/specs/rvp-news.md "Layout must hold". star() and whole() throw on a drawing that breaks it, so building every one is the test.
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
    const all = whole(lang);
    assert.deepEqual(check(all), []);
    // The whole web draws recorded relations only (memberships are read in "Who belongs where"); past 1,000px tall it
    // leaves out systems whose only tie is to the middle and counts them.
    const claims = claimTies(), inClaims = new Set(claims.flatMap((t) => [t.from, t.to]));
    assert.equal(all.nodes.length + all.left, inClaims.size);
    assert.equal(all.lines.length, claims.filter((t) => all.nodes.some((n) => n.s === t.from) && all.nodes.some((n) => n.s === t.to)).length);
    assert.ok(all.lines.every((l) => l.type !== "member") && all.nodes[0].mid && all.nodes[0].s === hub() && all.h <= 1000, `whole web is ${all.h}px tall`);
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
  if (STAGED) {
    const senate = groups.find((g) => g.group.slug === "california-state-senate")!;
    assert.equal(senate.partOf?.slug, "california-state-legislature");
    assert.deepEqual(senate.rows.map((r) => [r.party?.slug, r.members.map((m) => m.slug)]), [["democratic-party", ["mike-mcguire", "monique-limon"]], ["republican-party", ["brian-jones", "roger-niello"]]]);
    assert.ok(groups.find((g) => g.group.slug === "u-s-house-of-representatives")!.rows.some((r) => r.party === null && r.members.some((m) => m.slug === "kevin-kiley")));
  }
});

// design/specs/rvp-news.md "Former ties": a tie that ended on or before the build day is in no web, no count and no
// current list, and both systems' pages say it in the past tense.
test("former ties: not drawn, not counted, read as past on both systems' pages", () => {
  for (const t of TIES) assert.ok(!former(t), `${t.from.slug} ${t.type} ${t.to.slug}`);
  for (const s of SYSTEMS) assert.ok(profile(s).links.every((l) => !former(l)) && profile(s).formerLinks.every((l) => former(l)), s.slug);
  if (!STAGED) return assert.equal(FORMER.length, 0);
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
  // Kirk has only ended ties: no drawing, no count, three past rows A to Z. Turning Point USA keeps its five current ones.
  const k = connections(kirk, "en");
  assert.deepEqual([degree(kirk), star(kirk, "en", true), k.drawn.length, k.former.map((d) => d.other.slug)], [0, null, 0, ["donald-trump", "gavin-newsom", "turning-point-usa"]]);
  assert.deepEqual(connections(tpusa, "en").drawn.map((d) => d.other.slug), ["andrew-kolvet", "candace-owens", "donald-trump", "erika-kirk", "gavin-newsom"]);
  assert.ok(whole("en").nodes.every((n) => n.s !== kirk) && claimTies().every((t) => t.from !== kirk && t.to !== kirk));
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

// The build day decides. The module is loaded again with the clock set: the day before Kirk's ties end they are all
// current; on the day they end they are former.
test("former ties: a tie that ends after the build day is still current; one that ends on it is former", async (t) => {
  if (!STAGED) return;
  for (const [day, current] of [["2025-09-09", true], ["2025-09-10", false]] as const) {
    t.mock.timers.enable({ apis: ["Date"], now: new Date(`${day}T12:00:00Z`) });
    const at = `../src/rvp/news/data.ts?built=${day}`, then: typeof import("../src/rvp/news/data.ts") = await import(at);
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

test("no two lines leave untied neighbors toward each other at one height", () => {
  for (const lang of ["en", "es"] as const) assert.deepEqual(facing(whole(lang)).map(([a, b]) => `${a.l.from.slug} ${b.l.from.slug}`), []);
});
