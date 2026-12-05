// The web of systems (design/specs/rvp-news.md "Connections, the web"; Rod 12/3: "build like a spider web"): where each
// node and line of a drawing goes, worked out at build time so the page ships plain SVG with no script. A small web
// puts one system in the middle with its drawn ties around it; the whole web (news home, wide screens) puts every
// system that has a drawn tie on a grid around the most connected one. `check` is the spec's "layout must hold":
// a drawing that breaks it fails the build, and the fix is the Designer's call, not a workaround here.
import { SYSTEMS, TIES, degree, groupOf, type Lang, type System, type Tie } from "./data.ts";

export type Node = { s: System; x: number; y: number; w: number; h: number; lines: string[]; kind: string; mid: boolean };
/**
 * A line from (x1, y1) to (x2, y2). With `via` it leaves and arrives level. `{ s1, c, s2 }`: level to x = s1, one
 * S-bend whose two control points sit at x = c, level again from x = s2. `{ lane }`: level out to x = lane, round the
 * corner (radius TURN), straight down or up that lane, round the corner and level back in.
 */
export type Line = { x1: number; y1: number; x2: number; y2: number; type: string; from: System; to: System; via?: { s1: number; c: number; s2: number } | { lane: number } };
export const TURN = 10;
/** The points a line passes through, close enough together to test it as short straight pieces. */
export const trace = (l: Pick<Line, "x1" | "y1" | "x2" | "y2" | "via">): [number, number][] => {
  if (!l.via) return [[l.x1, l.y1], [l.x2, l.y2]];
  if ("lane" in l.via) { const x = l.via.lane, s = Math.sign(l.y2 - l.y1) * TURN, o = Math.sign(x - l.x1) * TURN; return [[l.x1, l.y1], [x - o, l.y1], [x, l.y1 + s], [x, l.y2 - s], [x - o, l.y2], [l.x2, l.y2]]; }
  const { s1, c, s2 } = l.via, pts: [number, number][] = [[l.x1, l.y1]];
  for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; pts.push([u * u * u * s1 + 3 * u * t * c + t * t * t * s2, l.y1 + (l.y2 - l.y1) * (3 * t * t - 2 * t * t * t)]); }
  return [...pts, [l.x2, l.y2]];
};
export type Drawing = { w: number; h: number; nodes: Node[]; lines: Line[]; left: number };

// A node is at least 56 tall, so it is still a 48px target where the phone drawing renders at 0.875 (a 320px screen).
const MIN_H = 56;
const PAD = 8, ICON = 16, LINE = 18, GAP = 28, INSET = 12, MEMBER = ["member", "part_of"];
// Inter 500 at 14px as the browser measures it (12/3), rounded up; the browser test checks every name against its node.
const charWidth = (c: string) => (" iljIíÍ".includes(c) ? 3.6 : ".,':;|!".includes(c) ? 4.4 : "ftr()1".includes(c) ? 5.3 : c === "-" ? 6 : c === "s" ? 7 : "bdgpq".includes(c) ? 8.7 : "mMW".includes(c) ? 12.1
  : c === "w" ? 11.3 : "GHNOQUÓÚÑ".includes(c) ? 10.4 : "EFJLTY".includes(c) ? 7.8 : /[A-ZÁÉ&]/.test(c) ? 9.6 : /[0-9]/.test(c) ? 8.7 : 7.8);
const textWidth = (s: string) => [...s].reduce((n, c) => n + charWidth(c), 0);

/** A node sized to its name: wrapped at spaces only, never cut, never wider than `max` unless one word is. */
function node(s: System, lang: Lang, max: number, mid = false): Node {
  const lines: string[] = [];
  for (const word of s.name[lang].split(" ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && textWidth(`${last} ${word}`) <= max - 2 * PAD) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const kind = groupOf(s);
  return { s, x: 0, y: 0, w: Math.ceil(Math.max(64, ...lines.map((l) => textWidth(l) + 2 * PAD))), h: Math.max(MIN_H, 16 + (kind === "other" ? 0 : ICON + 4) + lines.length * LINE), lines, kind, mid };
}

const other = (t: Tie, s: System) => (t.from === s ? t.to : t.from);
/** A system's drawn neighbors: the most connected first, then A to Z. */
const neighbors = (s: System, lang: Lang) => [...new Set(TIES.filter((t) => t.from === s || t.to === s).map((t) => other(t, s)))]
  .sort((a, b) => degree(b) - degree(a) || a.name[lang].localeCompare(b.name[lang], lang));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The line between two nodes: straight down or across where they face each other (as near `hub` as fits), otherwise center to center, cut off at each node's edge. */
function segment(a: Node, b: Node, hub: { x: number; y: number }) {
  const lo = Math.max(a.x, b.x) + INSET, hi = Math.min(a.x + a.w, b.x + b.w) - INSET;
  const top = Math.max(a.y, b.y) + INSET, bottom = Math.min(a.y + a.h, b.y + b.h) - INSET;
  const below = b.y > a.y, right = b.x > a.x;
  if (lo <= hi) { const x = clamp(hub.x, lo, hi); return { x1: x, y1: below ? a.y + a.h : a.y, x2: x, y2: below ? b.y : b.y + b.h }; }
  if (top <= bottom) { const y = clamp(hub.y, top, bottom); return { x1: right ? a.x + a.w : a.x, y1: y, x2: right ? b.x : b.x + b.w, y2: y }; }
  const ax = a.x + a.w / 2, ay = a.y + a.h / 2, dx = b.x + b.w / 2 - ax, dy = b.y + b.h / 2 - ay;
  const ta = Math.min(a.w / 2 / Math.abs(dx), a.h / 2 / Math.abs(dy)), tb = Math.min(b.w / 2 / Math.abs(dx), b.h / 2 / Math.abs(dy));
  return { x1: ax + dx * ta, y1: ay + dy * ta, x2: ax + dx * (1 - tb), y2: ay + dy * (1 - tb) };
}

/** One line per tie between drawn nodes; two verbs on one pair run 8px apart. */
function lines(nodes: Node[], hub?: Node): Line[] {
  const at = new Map(nodes.map((n) => [n.s, n])), out: Line[] = [];
  const ties = TIES.filter((t) => at.has(t.from) && at.has(t.to) && (!hub || t.from === hub.s || t.to === hub.s));
  for (const t of ties) {
    const [a, b] = [at.get(t.from)!, at.get(t.to)!];
    const pair = ties.filter((x) => (x.from === t.from && x.to === t.to) || (x.from === t.to && x.to === t.from));
    const first = at.get(pair[0].from)!, second = at.get(pair[0].to)!;
    const g = segment(first, second, hub ? { x: hub.x + hub.w / 2, y: hub.y + hub.h / 2 } : { x: (first.x + first.w / 2 + second.x + second.w / 2) / 2, y: (first.y + first.h / 2 + second.y + second.h / 2) / 2 });
    const len = Math.hypot(g.x2 - g.x1, g.y2 - g.y1) || 1, off = (pair.indexOf(t) - (pair.length - 1) / 2) * 8;
    const dx = (-(g.y2 - g.y1) / len) * off, dy = ((g.x2 - g.x1) / len) * off, flip = a !== first;
    out.push({ x1: (flip ? g.x2 : g.x1) + dx, y1: (flip ? g.y2 : g.y1) + dy, x2: (flip ? g.x1 : g.x2) + dx, y2: (flip ? g.y1 : g.y2) + dy, type: MEMBER.includes(t.type) ? "member" : t.type, from: t.from, to: t.to });
  }
  return out;
}

const hits = (l: { x1: number; y1: number; x2: number; y2: number }, n: Node, m = 6) => {
  // Liang-Barsky: does the segment pass through the node's box (grown by m)?
  let t0 = 0, t1 = 1;
  const dx = l.x2 - l.x1, dy = l.y2 - l.y1;
  for (const [p, q] of [[-dx, l.x1 - (n.x - m)], [dx, n.x + n.w + m - l.x1], [-dy, l.y1 - (n.y - m)], [dy, n.y + n.h + m - l.y1]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
    if (t0 > t1) return false;
  }
  return true;
};
/** "Layout must hold": every node inside the drawing, no node over another, no line under a node that isn't one of its ends, every line at least 24px long. */
export function check(d: Drawing): string[] {
  const bad: string[] = [];
  d.nodes.forEach((a, i) => {
    if (a.x < 0 || a.y < 0 || a.x + a.w > d.w || a.y + a.h > d.h) bad.push(`${a.s.slug} leaves the drawing`);
    for (const b of d.nodes.slice(i + 1)) if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) bad.push(`${a.s.slug} covers ${b.s.slug}`);
  });
  for (const l of d.lines) {
    const pts = trace(l), pieces = pts.slice(1).map(([x2, y2], i) => ({ x1: pts[i][0], y1: pts[i][1], x2, y2 }));
    if (pieces.reduce((n, p) => n + Math.hypot(p.x2 - p.x1, p.y2 - p.y1), 0) < 24) bad.push(`the line ${l.from.slug} to ${l.to.slug} shows under 24px`);
    if (pts.some(([x, y]) => x < 0 || y < 0 || x > d.w || y > d.h)) bad.push(`the line ${l.from.slug} to ${l.to.slug} leaves the drawing`);
    for (const n of d.nodes) if (n.s !== l.from && n.s !== l.to && pieces.some((p) => hits(p, n))) bad.push(`the line ${l.from.slug} to ${l.to.slug} runs under ${n.s.slug}`);
  }
  return bad;
}
const held = (d: Drawing, what: string) => { const bad = check(d); if (bad.length) throw new Error(`RVP web, ${what}: ${bad.join("; ")}. Take it to Designer (design/specs/rvp-news.md).`); return d; };

/** Rows stacked top to bottom, each as tall as its tallest node, GAP apart; a node sits in the middle of its row. */
function stack(rows: Node[][], w: number): number {
  let y = 2;
  for (const row of rows.filter((r) => r.length)) { const h = Math.max(...row.map((n) => n.h)); for (const n of row) n.y = y + (h - n.h) / 2; y += h + GAP; }
  return y - GAP + 2;
}

/**
 * A small web: `s` in the middle, its neighbors around it (8 on a phone, 14 on a wider screen), or null with no drawn tie.
 * Phone (311 wide): pairs above and below, the nearer pair at the edges and the farther pair by the center line, so
 * the far lines run straight up and down between the near pair. Wider (600): one each side, pairs above and below,
 * then rows of four beyond those.
 */
export function star(s: System, lang: Lang, wide: boolean): Drawing | null {
  const all = neighbors(s, lang), W = wide ? 600 : 311, shown = all.slice(0, wide ? 14 : 8);
  if (!all.length) return null;
  const mid = node(s, lang, wide ? 150 : 200, true);
  mid.x = (W - mid.w) / 2;
  const up2: Node[] = [], up1: Node[] = [], row0: Node[] = [mid], down1: Node[] = [], down2: Node[] = [];
  const put = (row: Node[], i: number, max: number, x: (w: number) => number) => { if (shown[i]) { const n = node(shown[i], lang, max); n.x = x(n.w); row.push(n); } };
  if (wide) {
    put(row0, 0, 136, () => 2); put(row0, 1, 136, (w) => W - 2 - w);
    // With a system in the outer place of the row of four beyond it, a name in the pair wraps sooner (110): the outer
    // system's line runs past the pair's inside corner and a 136px node there sits under it.
    [up1, down1].forEach((row, r) => { const max = shown[10 + 2 * r] ? 110 : 136; put(row, 2 + 2 * r, max, () => 2); put(row, 3 + 2 * r, max, (w) => W - 2 - w); });
    // Rows of four: the two inner places first, then the two outer ones.
    [up2, down2].forEach((row, r) => [1, 2].forEach((slot, k) => put(row, 6 + 2 * r + k, 126, (w) => 75 + 150 * slot - w / 2)));
    [up2, down2].forEach((row, r) => [0, 3].forEach((slot, k) => put(row, 10 + 2 * r + k, 126, (w) => 75 + 150 * slot - w / 2)));
  } else if (shown.length <= 2) {
    put(up1, 0, 200, (w) => (W - w) / 2); put(down1, 1, 200, (w) => (W - w) / 2);
  } else {
    const rows = [up1, down1, up2, down2];
    rows.forEach((row, r) => {
      const far = r > 1, alone = !shown[2 * r + 1];
      put(row, 2 * r, alone ? 200 : far ? 142 : 125, (w) => (alone ? (W - w) / 2 : far ? W / 2 - 4.5 - w : 1));
      put(row, 2 * r + 1, far ? 142 : 125, (w) => (far ? W / 2 + 4.5 : W - 1 - w));
    });
  }
  const h = stack([up2, up1, row0, down1, down2], W), nodes = [mid, ...up2, ...up1, ...row0.slice(1), ...down1, ...down2];
  return held({ w: W, h, nodes, lines: lines(nodes, mid), left: all.length - shown.length }, `${s.slug} (${lang}, ${wide ? "wide" : "phone"})`);
}

// 904 wide at most: at 840px the card leaves 776px, and names must still render at 12px (14px x 776 / 904).
const COL = 172, EDGE = 22, WHOLE = 5 * COL + 2 * EDGE, CAP = 1000;
/** Pairs of level line ends that point at each other across one gap, less than 16px apart in height: from untied nodes only. */
export function facing(d: Drawing) {
  const ends = d.lines.flatMap((l) => { const v = l.via; return v && "s1" in v ? [
    { l, x: l.x1, y: l.y1, to: l.y2, right: v.s1 > l.x1, set: (y: number) => { l.y1 = y; } },
    { l, x: l.x2, y: l.y2, to: l.y1, right: v.s2 > l.x2, set: (y: number) => { l.y2 = y; } }] : []; });
  const pair = (l: Line) => [l.from.id, l.to.id].sort().join();
  return ends.flatMap((a) => ends.filter((b) => a.right && !b.right && pair(a.l) !== pair(b.l) && b.x > a.x && b.x - a.x < COL && Math.abs(a.y - b.y) < 15.9).map((b) => [a, b] as const));
}

/** The ties the whole web draws (Designer 12/4): recorded relations only. Memberships are read on the index, "Who belongs where". */
export const claimTies = () => TIES.filter((t) => !MEMBER.includes(t.type));
const wholes = new Map<Lang, Drawing>();
/**
 * The whole web (news home from 840px), built so it holds: the system with the most recorded relations is one tall
 * node in the middle column; the systems tied to it stack in the column on each side, A to Z down the left and then the
 * right, each with a straight line across to the middle; a system one step further out sits in the outside column by
 * the ones it is tied to and is joined by a curve through the gap between the columns (or down the outside edge when
 * both are in one column); a group with no tie to the middle gets a row underneath. Systems that reach each other
 * without the middle stay on one side. Past CAP tall, middle-only neighbors are left out from the end of A to Z.
 */
export function whole(lang: Lang): Drawing {
  const cached = wholes.get(lang);
  if (cached) return cached;
  const ties = claimTies(), adj = new Map<System, Set<System>>();
  for (const t of ties) for (const [a, b] of [[t.from, t.to], [t.to, t.from]]) (adj.get(a) ?? adj.set(a, new Set()).get(a)!).add(b);
  const az = (a: System, b: System) => a.name[lang].localeCompare(b.name[lang], lang);
  const all = [...adj.keys()].sort(az), near = (s: System) => [...adj.get(s)!].sort(az);
  const midS = [...all].sort((a, b) => adj.get(b)!.size - adj.get(a)!.size || a.name.en.localeCompare(b.name.en))[0];
  // The groups left once the middle is taken out, each walked outward from the systems tied to the middle.
  const seen = new Set<System>([midS]), groups: System[][] = [];
  for (const s of [...near(midS), ...all]) {
    if (seen.has(s)) continue;
    const g: System[] = [], first = near(midS).filter((n) => !seen.has(n) && reach(n, s));
    for (const q = first.length ? first : [s]; q.length;) { const n = q.shift()!; if (seen.has(n)) continue; seen.add(n); g.push(n); q.push(...near(n).filter((o) => !seen.has(o))); }
    groups.push(g);
  }
  function reach(from: System, to: System) { const got = new Set([midS, from]); for (const q = [from]; q.length;) { const n = q.shift()!; if (n === to) return true; for (const o of adj.get(n)!) if (!got.has(o)) { got.add(o); q.push(o); } } return false; }
  const isNear = (s: System) => adj.get(midS)!.has(s);

  const build = (out: Set<System>): Drawing => {
    const mid = node(midS, lang, COL - 34, true), place = new Map<System, { n: Node; col: number }>([[midS, { n: mid, col: 2 }]]);
    const put = (s: System, col: number) => { const n = node(s, lang, COL - 34); n.x = EDGE + col * COL + (COL - n.w) / 2; place.set(s, { n, col }); return n; };
    const tied = groups.map((g) => g.filter((s) => !out.has(s))).filter((g) => g.some(isNear)).sort((a, b) => az(a.find(isNear)!, b.find(isNear)!));
    const total = tied.reduce((n, g) => n + g.filter(isNear).length, 0);
    let count = 0, bottom = 0;
    const sides: System[][][] = [[], []];
    for (const g of tied) { sides[count * 2 >= total ? 1 : 0].push(g); count += g.filter(isNear).length; }
    sides.forEach((side, k) => {
      const rows: Node[][] = [], rowOf = new Map<System, number>(), far: (Node | undefined)[] = [];
      for (const g of side) for (const s of g.filter(isNear).sort(az)) { rowOf.set(s, rows.length); rows.push([put(s, k ? 3 : 1)]); }
      // One step further out: the free place in the outside column nearest the rows of the systems it is tied to.
      for (const g of side) for (const s of g.filter((x) => !isNear(x))) {
        const mates = near(s).filter((o) => rowOf.has(o)).map((o) => rowOf.get(o)!), want = Math.round(mates.reduce((a, b) => a + b, 0) / (mates.length || 1));
        let r = want;
        for (let d = 0; far[r]; d++) { r = want + d; if (!far[r]) break; r = want - d; if (r >= 0 && !far[r]) break; r = want + d + 1; }
        far[r] = put(s, k ? 4 : 0); rowOf.set(s, r);
      }
      // Systems in the outside column that are tied to each other move next to each other where they can: two places
      // swap while that shortens the column's own lines. A line that still passes another system needs a lane down the
      // outside edge, and the edge has room for two.
      const own = ties.filter((t) => far.some((n) => n?.s === t.from) && far.some((n) => n?.s === t.to));
      const span = () => own.reduce((n, t) => n + Math.abs(rowOf.get(t.from)! - rowOf.get(t.to)!), 0);
      for (let better = true; better;) {
        better = false;
        for (let r = 0; r + 1 < far.length; r++) {
          const swap = () => { [far[r], far[r + 1]] = [far[r + 1], far[r]]; for (const i of [r, r + 1]) if (far[i]) rowOf.set(far[i]!.s, i); };
          const before = span();
          swap();
          if (span() < before) better = true; else swap();
        }
      }
      far.forEach((n, r) => { if (n) (rows[r] ??= []).push(n); });
      let y = 2;
      for (let r = 0; r < rows.length; r++) { const row = rows[r] ?? []; const h = Math.max(MIN_H, ...row.map((n) => n.h)); for (const n of row) n.y = y + (h - n.h) / 2; y += h + GAP; }
      bottom = Math.max(bottom, y - GAP);
    });
    mid.x = EDGE + 2 * COL + (COL - mid.w) / 2; mid.y = 2; mid.h = Math.max(mid.h, bottom - 2);
    // A group with no tie to the middle: its own row underneath, side by side from the second column.
    let y = mid.y + mid.h + GAP;
    for (const g of groups.filter((x) => !x.some(isNear)).sort((a, b) => az(a[0], b[0]))) {
      const row = g.map((s, i) => put(s, (g.length > 4 ? 0 : 1) + i)), h = Math.max(...row.map((n) => n.h));
      for (const n of row) n.y = y + (h - n.h) / 2;
      y += h + GAP;
    }
    const nodes = [mid, ...[...place.values()].map((p) => p.n).filter((n) => n !== mid)];
    // An outside column nobody stands in takes no room: the drawing narrows and stays centered in its card.
    const cols = [...place.values()].map((p) => p.col), first = Math.min(...cols), width = WHOLE - (first + 4 - Math.max(...cols)) * COL;
    for (const n of nodes) n.x -= first * COL;
    const shift = first * COL;
    const d: Drawing = { w: width, h: Math.ceil(Math.max(...nodes.map((n) => n.y + n.h)) + 2), nodes, lines: [], left: out.size };

    // Lines. Where several leave one side of a node they spread 12px apart, in the order of where they go.
    const drawn = ties.filter((t) => place.has(t.from) && place.has(t.to)), cy = (n: Node) => n.y + n.h / 2;
    const ports = new Map<string, System[]>();
    const sideOf = (a: System, b: System) => { const A = place.get(a)!, B = place.get(b)!; return A.col === B.col ? (A.col < 2 ? "l" : "r") : A.col < B.col ? "r" : "l"; };
    for (const t of drawn) for (const [a, b] of [[t.from, t.to], [t.to, t.from]]) { const k = `${a.id}${sideOf(a, b)}`; if (!(ports.get(k) ?? ports.set(k, []).get(k)!).includes(b)) ports.get(k)!.push(b); }
    for (const list of ports.values()) list.sort((a, b) => cy(place.get(a)!.n) - cy(place.get(b)!.n));
    const port = (a: System, b: System) => { const n = place.get(a)!.n, list = ports.get(`${a.id}${sideOf(a, b)}`)!; return cy(n) + clamp((list.indexOf(b) - (list.length - 1) / 2) * 12, 10 - n.h / 2, n.h / 2 - 10); };
    const lanes = new Map<number, number>(), arcs = new Map<number, { k: number; span: [number, number] }[]>();
    // Shorter same-column lines first, so the shorter of two that overlap gets the inside lane.
    const reach = (t: Tie) => Math.abs(cy(place.get(t.from)!.n) - cy(place.get(t.to)!.n));
    for (const t of [...drawn].sort((a, b) => reach(a) - reach(b))) {
      const A = place.get(t.from)!, B = place.get(t.to)!, a = A.n, b = B.n;
      const twin = drawn.filter((x) => (x.from === t.from && x.to === t.to) || (x.from === t.to && x.to === t.from)), off = (twin.indexOf(t) - (twin.length - 1) / 2) * 8;
      const edge = (n: Node, s: string) => (s === "r" ? n.x + n.w : n.x);
      let l: Line;
      if (a === mid || b === mid) {
        // Straight across to the tall middle node, at the other system's height.
        const o = a === mid ? b : a, y = cy(o) + off, ox = edge(o, o.x < mid.x ? "r" : "l"), mx = edge(mid, o.x < mid.x ? "l" : "r");
        l = { x1: a === mid ? mx : ox, y1: y, x2: a === mid ? ox : mx, y2: y, type: t.type, from: t.from, to: t.to };
      } else if (A.col !== B.col) {
        // Across the gap between two columns: level out of each node, one S-curve in the gap. Each curve keeps its own lane.
        const lo = Math.min(A.col, B.col), gx = EDGE - shift + (lo + 1) * COL + (Math.abs(A.col - B.col) > 1 ? COL * (Math.abs(A.col - B.col) - 1) / 2 : 0), k = lanes.get(lo) ?? 0;
        lanes.set(lo, k + 1);
        const lane = gx + ((k % 3) - 1) * 4, dir = A.col < B.col ? 1 : -1;
        l = { x1: edge(a, sideOf(t.from, t.to)), y1: port(t.from, t.to) + off, x2: edge(b, sideOf(t.to, t.from)), y2: port(t.to, t.from) + off, type: t.type, from: t.from, to: t.to, via: { s1: lane - dir * 8, c: lane, s2: lane + dir * 8 } };
      } else {
        const between = nodes.filter((n) => n !== a && n !== b && place.get(n.s)!.col === A.col && n.y > Math.min(a.y, b.y) && n.y < Math.max(a.y, b.y));
        if (!between.length && A.col !== 2) {
          // One above the other with nothing between: straight down.
          const x = Math.max(a.x, b.x) + Math.min(a.x + a.w - Math.max(a.x, b.x), b.x + b.w - Math.max(a.x, b.x)) / 2 + off, down = b.y > a.y;
          l = { x1: x, y1: down ? a.y + a.h : a.y, x2: x, y2: down ? b.y : b.y + b.h, type: t.type, from: t.from, to: t.to };
        } else {
          // Same column, others between: out to a lane beyond the column, straight along it, and back in. Two that
          // overlap take lanes 24px apart (the shorter one inside), so where they cross, one runs level across the
          // other's straight run and they never read as one forking line (Designer 12/4).
          const s = sideOf(t.from, t.to), sign = s === "l" ? -1 : 1, y1 = port(t.from, t.to) + off, y2 = port(t.to, t.from) + off;
          const span: [number, number] = [Math.min(y1, y2) - 12, Math.max(y1, y2) + 12], taken = arcs.get(A.col) ?? arcs.set(A.col, []).get(A.col)!;
          let k = 0;
          while (taken.some((x) => x.k === k && x.span[0] < span[1] && span[0] < x.span[1])) k++;
          taken.push({ k, span });
          const lane = sign * Math.max(...nodes.filter((n) => place.get(n.s)!.col === A.col).map((n) => sign * edge(n, s))) + sign * (12 + 24 * k);
          l = { x1: edge(a, s), y1, x2: edge(b, s), y2, type: t.type, from: t.from, to: t.to, via: { lane } };
        }
      }
      d.lines.push(l);
    }
    // Two untied neighbors whose lines leave toward each other at one height read as one line: the two ends go 16px apart,
    // the one whose line heads lower below (Designer 12/5).
    for (const [l, r] of facing(d)) { const m = (l.y + r.y) / 2, s = l.to <= r.to ? -8 : 8; l.set(m + s); r.set(m - s); }
    return d;
  };

  // The size cap: leave out the middle's neighbors that have no other tie, from the end of A to Z, until it fits.
  const out = new Set<System>();
  let d = build(out);
  for (const only = near(midS).filter((s) => adj.get(s)!.size === 1); d.h > CAP && only.length;) { out.add(only.pop()!); d = build(out); }
  held(d, `the whole web (${lang})`);
  wholes.set(lang, d);
  return d;
}

/** Tab order: the middle node, then clockwise from the top. */
export const tabOrder = (d: Drawing) => {
  const mid = d.nodes.find((n) => n.mid)!, cx = mid.x + mid.w / 2, cy = mid.y + mid.h / 2;
  const angle = (n: Node) => (Math.atan2(n.x + n.w / 2 - cx, cy - (n.y + n.h / 2)) + 2 * Math.PI) % (2 * Math.PI);
  return [mid, ...d.nodes.filter((n) => n !== mid).sort((a, b) => angle(a) - angle(b) || Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))];
};
/** The systems with the most drawn ties first (the news home's phone web starts from the first). */
export const hub = () => [...SYSTEMS].sort((a, b) => degree(b) - degree(a) || a.name.en.localeCompare(b.name.en))[0];
