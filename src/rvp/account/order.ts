// Story order for a signed-in person (docs/adr/0007): stories whose topics match what their test result says matters to them come
// first. It orders and never hides: every story stays on the page (fairness, Rod 12/5). Runs only in the browser; the server never
// learns which stories a person sees. Pure, so it is tested alone (tests/rvp-order.test.ts).
export type FacetTerm = { facet: string; term: string; weight: number };

/** How much one story matches: the sum over its topics of (facet score / 100) x weight. 0 when nothing maps. */
export function match(terms: readonly string[], scores: Record<string, number>, map: readonly FacetTerm[]): number {
  let m = 0;
  for (const f of map) if (terms.includes(f.term)) m += ((scores[f.facet] ?? 0) / 100) * f.weight;
  return m;
}

/** The stories, best match first; equal matches keep the order they came in (newest first). */
export function orderFor<T extends { terms: readonly string[] }>(stories: readonly T[], scores: Record<string, number> | null, map: readonly FacetTerm[]): T[] {
  if (!scores || map.length === 0) return [...stories];
  return stories.map((s, i) => ({ s, i, m: match(s.terms, scores, map) })).sort((a, b) => b.m - a.m || a.i - b.i).map((x) => x.s);
}
