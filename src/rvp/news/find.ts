// Finding systems (Batch 31, Rod 12/6: "the page is way too long ... at least a search tab or trending"): search over
// names in both languages and Wikidata ids, forgiving a typo, and the trending order. Pure, so tests/rvp-news.test.ts pins it.
import { storiesOf, type Story, type System } from "./data.ts";

/** Lowercase with accents and punctuation gone, so "Gobernador de California" matches "gobernador california". */
export const norm = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Edit distance, stopping once it passes `max`. */
function within(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...row) > max) return false;
    prev = row;
  }
  return prev[b.length] <= max;
}

/** How well a query matches some text: 3 starts the text, 2 every word starts a word, 1 every word is within a typo or two
 *  of a word (one from 4 letters, two from 8), 0 no match. */
export function score(q: string, text: string) {
  const n = norm(q), t = norm(text);
  if (!n) return 0;
  if (t.startsWith(n)) return 3;
  const words = t.split(" "), asked = n.split(" ");
  if (asked.every((a) => words.some((w) => w.startsWith(a)))) return 2;
  const typo = (a: string) => (a.length >= 8 ? 2 : a.length >= 4 ? 1 : 0);
  return asked.every((a) => words.some((w) => within(a, w.slice(0, a.length + typo(a)), typo(a)) || within(a, w, typo(a)))) ? 1 : 0;
}

/** A system's best match on its English or Spanish name, or its Wikidata id typed exactly ("Q30"). */
export const matchSystem = (q: string, s: System) =>
  s.qid && q.trim().toUpperCase() === s.qid ? 4 : Math.max(score(q, s.name.en), score(q, s.name.es));
export const matchStory = (q: string, st: Story) => Math.max(score(q, st.title.en), score(q, st.title.es));

const DAY = 86_400_000;
/** Stories in the 7 days up to `now` and the 7 before. */
export function trend(s: System, now: number) {
  let last = 0, before = 0;
  for (const st of storiesOf(s)) {
    if (!st.date) continue;
    const ago = (now - Date.parse(`${st.date}T00:00:00Z`)) / DAY;
    if (ago >= 0 && ago < 7) last++;
    else if (ago >= 7 && ago < 14) before++;
  }
  return { last, rise: last - before };
}
/** Trending: in the news this week, rising fastest first, then most stories. */
export const trending = (list: System[], now: number) =>
  list.map((s) => ({ s, ...trend(s, now) })).filter((x) => x.last > 0).sort((a, b) => b.rise - a.rise || b.last - a.last).map((x) => x.s);
/** The day a system first appeared in a story; "recently added" reads this, since the feed carries no added date. */
export const firstSeen = (s: System) => storiesOf(s).reduce<string | null>((m, st) => (st.date && (!m || st.date < m) ? st.date : m), null);
