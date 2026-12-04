// The RVP System news data (src/rvp/news): `node --test tests/rvp-news.test.ts`. Loading the module runs its checks
// (every id resolves, every phrase has its Spanish); these pin what the pages rely on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { STAGED, STORIES, SYSTEMS, TIES, belong, connections, degree, systemBySlug, onlySource, profile } from "../src/rvp/news/data.ts";
import { check, claimTies, hub, star, tabOrder, whole } from "../src/rvp/news/weblayout.ts";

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
  assert.deepEqual([p.resources.length, p.processes.length, p.said.length, p.shown.length, p.timeline.length, p.links.length, p.ownWords.length], [2, 1, 7, 6, 6, STAGED ? 21 : 9, 6]);
  assert.equal(p.gap?.enough, false);
});

test("connections: a drawn tie is a recorded relation or a sourced membership; sharing a story is listed apart", () => {
  const newsom = systemBySlug("gavin-newsom")!, c = connections(newsom, "en");
  assert.equal(c.drawn.length, degree(newsom));
  assert.deepEqual(c.drawn.find((d) => d.other.slug === "democratic-party")?.ties.map((t) => t.type), ["member"]);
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
  for (const g of groups) assert.ok(g.rows.length > 0 && g.rows.every((r) => r.members.length > 0), g.group.slug);
  // Every membership is readable in some card: under its body, or under its party when the member is in no body.
  for (const t of member) assert.ok(groups.some((g) => (g.group === t.to || g.rows.some((r) => r.party === t.to)) && g.rows.some((r) => r.members.includes(t.from))), `${t.from.slug} in ${t.to.slug}`);
  if (STAGED) {
    const senate = groups.find((g) => g.group.slug === "california-state-senate")!;
    assert.equal(senate.partOf?.slug, "california-state-legislature");
    assert.deepEqual(senate.rows.map((r) => [r.party?.slug, r.members.map((m) => m.slug)]), [["democratic-party", ["mike-mcguire", "monique-limon"]], ["republican-party", ["brian-jones", "roger-niello"]]]);
    assert.ok(groups.find((g) => g.group.slug === "u-s-house-of-representatives")!.rows.some((r) => r.party === null && r.members.some((m) => m.slug === "kevin-kiley")));
  }
});
