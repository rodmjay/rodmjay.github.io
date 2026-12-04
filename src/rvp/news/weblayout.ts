// The web of systems (design/specs/rvp-news.md "Connections, the web"; Rod 12/3: "build like a spider web"): where each
// node and line of a drawing goes, worked out at build time so the page ships plain SVG with no script. A small web
// puts one system in the middle with its drawn ties around it; the whole web (news home, wide screens) puts every
// system that has a drawn tie on a grid around the most connected one. `check` is the spec's "layout must hold":
// a drawing that breaks it fails the build, and the fix is the Designer's call, not a workaround here.
import { SYSTEMS, TIES, degree, groupOf, type Lang, type System, type Tie } from "./data.ts";

export type Node = { s: System; x: number; y: number; w: number; h: number; lines: string[]; kind: string; mid: boolean };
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

const hits = (l: Line, n: Node, m = 6) => {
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
    [up1, down1].forEach((row, r) => { put(row, 2 + 2 * r, 136, () => 2); put(row, 3 + 2 * r, 136, (w) => W - 2 - w); });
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

const COLS = 5, CELL = 176, ROWS = 7, WHOLE = COLS * CELL;
const crosses = (a: Line, b: Line) => {
  const d = (p: number, q: number, r: number, s: number, t: number, u: number) => (r - p) * (u - q) - (s - q) * (t - p);
  return d(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1) * d(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2) < 0 && d(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1) * d(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2) < 0;
};
const wholes = new Map<Lang, Drawing>();
/**
 * The whole web (news home from 840px): every system with a drawn tie on a 5-column grid, the most connected one in
 * the middle. Places are chosen by trying each move and swap and keeping any that shortens the lines, with a
 * line under a node or two lines crossing counted as far worse than any length. That can settle on a poor arrangement,
 * so it runs from a fixed series of shuffled starts and keeps the best: the same data always gives the same drawing.
 */
export function whole(lang: Lang): Drawing {
  const cached = wholes.get(lang);
  if (cached) return cached;
  const systems = SYSTEMS.filter((s) => degree(s) > 0).sort((a, b) => degree(b) - degree(a) || a.name.en.localeCompare(b.name.en));
  const nodes = systems.map((s, i) => node(s, lang, CELL - 26, i === 0));
  const mid = Math.floor(ROWS / 2), home = mid * COLS + Math.floor(COLS / 2);
  const slot = new Map<Node, number>();
  // A row is as tall as its tallest node; an empty row takes no room.
  const place = () => {
    const tall = Array<number>(ROWS).fill(0);
    for (const [n, k] of slot) tall[Math.floor(k / COLS)] = Math.max(tall[Math.floor(k / COLS)], n.h + GAP);
    for (const [n, k] of slot) { const r = Math.floor(k / COLS); n.x = (k % COLS) * CELL + (CELL - n.w) / 2; n.y = 2 + tall.slice(0, r).reduce((a, b) => a + b, 0) + (tall[r] - GAP - n.h) / 2; }
  };
  // For the search one line per connected pair is enough (lines() repeats this per tie for the final drawing).
  const byS = new Map(nodes.map((n) => [n.s, n]));
  const pairs = [...new Set(TIES.filter((t) => byS.has(t.from) && byS.has(t.to)).map((t) => [t.from.id, t.to.id].sort().join()))].map((k) => k.split(",").map((id) => nodes.find((n) => n.s.id === id)!));
  const cost = () => {
    place();
    const ls = pairs.map(([a, b]) => ({ ...segment(a, b, { x: (a.x + a.w / 2 + b.x + b.w / 2) / 2, y: (a.y + a.h / 2 + b.y + b.h / 2) / 2 }), type: "", from: a.s, to: b.s }));
    let c = 0;
    for (const l of ls) { c += Math.hypot(l.x2 - l.x1, l.y2 - l.y1) ** 2 / 1e4; for (const n of nodes) if (n.s !== l.from && n.s !== l.to && hits(l, n)) c += 1e4; }
    ls.forEach((a, i) => { for (const b of ls.slice(i + 1)) if (crosses(a, b)) c += 100; });
    // A slight pull toward the middle row keeps the drawing wide and short (a group with no tie to the middle has no other pull).
    for (const k of slot.values()) c += 0.3 * (Math.floor(k / COLS) - mid) ** 2;
    return c;
  };
  // Start: each system in the free place nearest the neighbor it hangs from, walking out from the middle; a group with no tie to the middle starts from the bottom left.
  const free = (near: number) => [...Array(ROWS * COLS).keys()].filter((k) => ![...slot.values()].includes(k))
    .sort((a, b) => Math.hypot((a % COLS) - (near % COLS), Math.floor(a / COLS) - Math.floor(near / COLS)) - Math.hypot((b % COLS) - (near % COLS), Math.floor(b / COLS) - Math.floor(near / COLS)) || a - b)[0];
  const at = new Map(nodes.map((n) => [n.s, n]));
  for (const root of nodes) {
    if (slot.has(root)) continue;
    slot.set(root, root.mid ? home : free((ROWS - 1) * COLS));
    for (const queue = [root]; queue.length;) { const n = queue.shift()!; for (const o of neighbors(n.s, lang)) { const m = at.get(o)!; if (!slot.has(m)) { slot.set(m, free(slot.get(n)!)); queue.push(m); } } }
  }
  const settle = () => {
    let best = cost();
    for (let better = true; better;) {
      better = false;
      for (const n of nodes.slice(1)) for (let k = 0; k < ROWS * COLS; k++) {
        const was = slot.get(n)!;
        if (k === was) continue;
        let there: Node | undefined;
        for (const [m, at] of slot) if (at === k) { there = m; break; }
        if (there?.mid) continue;
        slot.set(n, k); if (there) slot.set(there, was);
        const c = cost();
        if (c < best - 1e-9) { best = c; better = true; } else { slot.set(n, was); if (there) slot.set(there, k); }
      }
    }
    return best;
  };
  const start = new Map(slot);
  let seed = 7, best = settle(), kept = new Map(slot);
  const next = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let tries = 0; tries < 5; tries++) {
    for (const [n, k] of start) slot.set(n, k);
    for (let i = 0; i < 6; i++) { const a = nodes[1 + next(nodes.length - 1)], b = nodes[1 + next(nodes.length - 1)], ka = slot.get(a)!; slot.set(a, slot.get(b)!); slot.set(b, ka); }
    const c = settle();
    if (c < best) { best = c; kept = new Map(slot); }
  }
  for (const [n, k] of kept) slot.set(n, k);
  place();
  const d = held({ w: WHOLE, h: Math.ceil(Math.max(...nodes.map((n) => n.y + n.h)) + 2), nodes, lines: lines(nodes), left: 0 }, `the whole web (${lang})`);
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
