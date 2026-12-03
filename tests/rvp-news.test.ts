// The RVP System news data (src/rvp/news): `node --test tests/rvp-news.test.ts`. Loading the module runs its checks
// (every id resolves, every phrase has its Spanish); these pin what the pages rely on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { STORIES, SYSTEMS, systemBySlug, onlySource, profile } from "../src/rvp/news/data.ts";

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
    const n = p.resources.length + p.processes.length + p.said.length + p.shown.length + p.timeline.length + p.links.length + p.stories.length;
    assert.ok(n > 0, s.slug);
  }
});

test("a quote is shown only as the speaker's own words", () => {
  for (const s of SYSTEMS) for (const c of profile(s).ownWords) assert.ok(c.quote && c.speaker === s);
  for (const t of STORIES) for (const c of t.claims) assert.equal(Boolean(c.quote), Boolean(c.speaker), c.id);
});

test("the full profile reads as recorded", () => {
  const p = profile(systemBySlug("gavin-newsom")!);
  assert.deepEqual([p.resources.length, p.processes.length, p.said.length, p.shown.length, p.timeline.length, p.links.length, p.ownWords.length], [2, 1, 7, 6, 6, 7, 3]);
  assert.equal(p.gap?.enough, false);
});
