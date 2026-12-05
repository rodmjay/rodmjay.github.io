// The web of systems (design/specs/rvp-news.md "Connections, the web"; Rod 12/3: "build like a spider web"): where each
// node and line of a drawing goes, worked out at build time so the page ships plain SVG with no script. Each system page
// puts its own system in the middle with its drawn ties around it, every system the same way; no drawing covers them all
// (Rod 12/5: no single subject anchors the pages). `check` is the spec's "layout must hold": a drawing that breaks it
// fails the build, and the fix is the Designer's call, not a workaround here.
import { TIES, degree, groupOf, type Lang, type System, type Tie } from "./data.ts";

export type Node = { s: System; x: number; y: number; w: number; h: number; lines: string[]; kind: string; mid: boolean };
/** A straight line from (x1, y1) to (x2, y2). */
export type Line = { x1: number; y1: number; x2: number; y2: number; type: string; from: System; to: System };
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
    if (Math.hypot(l.x2 - l.x1, l.y2 - l.y1) < 24) bad.push(`the line ${l.from.slug} to ${l.to.slug} shows under 24px`);
    if ([[l.x1, l.y1], [l.x2, l.y2]].some(([x, y]) => x < 0 || y < 0 || x > d.w || y > d.h)) bad.push(`the line ${l.from.slug} to ${l.to.slug} leaves the drawing`);
    for (const n of d.nodes) if (n.s !== l.from && n.s !== l.to && hits(l, n)) bad.push(`the line ${l.from.slug} to ${l.to.slug} runs under ${n.s.slug}`);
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

/** Tab order: the middle node, then clockwise from the top. */
export const tabOrder = (d: Drawing) => {
  const mid = d.nodes.find((n) => n.mid)!, cx = mid.x + mid.w / 2, cy = mid.y + mid.h / 2;
  const angle = (n: Node) => (Math.atan2(n.x + n.w / 2 - cx, cy - (n.y + n.h / 2)) + 2 * Math.PI) % (2 * Math.PI);
  return [mid, ...d.nodes.filter((n) => n !== mid).sort((a, b) => angle(a) - angle(b) || Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))];
};
