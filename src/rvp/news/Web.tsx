// A drawing of the web of systems (design/specs/rvp-news.md "Connections, the web"): inline SVG laid out at build time
// (weblayout.ts). No script and no inline styles: colors and line patterns come from classes in rvpn.css. Every node is a
// link to that system's page, so a click walks the web page to page. Lines are decoration for assistive tech; the same
// ties are listed in words beside each drawing.
import type { ReactNode } from "react";
import Link from "next/link";
import { systemUrl, type Lang } from "./data";
import { words } from "./Layout";
import { TURN, tabOrder, type Drawing, type Line, type Node } from "./weblayout";

// 24px icons, one per kind of system; "other" has none.
export const KIND_ICON: Record<string, ReactNode> = {
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7Z" /></>,
  party: <path fillRule="evenodd" d="M8 2h8v9h-2V4h-4v7H8ZM3 12h18v9H3Zm5 3v2h8v-2Z" />,
  organization: <path fillRule="evenodd" d="M4 21V4h10v5h6v12h-7v-4h-2v4ZM7 7v2h2V7Zm0 4v2h2v-2Zm4-4v2h2V7Zm0 4v2h2v-2Zm5 1v2h2v-2Zm0 4v2h2v-2ZM7 15v2h2v-2Z" />,
  group: <><circle cx="12" cy="7.5" r="3" /><circle cx="4.75" cy="9.5" r="2.25" /><circle cx="19.25" cy="9.5" r="2.25" /><path d="M6.5 20c0-3.6 2.4-5.5 5.5-5.5s5.5 1.9 5.5 5.5ZM.5 19c0-2.9 1.8-4.5 4.25-4.5.5 0 1 .1 1.4.2C5.3 15.8 4.8 17.3 4.8 19Zm23 0c0-2.9-1.8-4.5-4.25-4.5-.5 0-1 .1-1.4.2.85 1.1 1.35 2.6 1.35 4.3Z" /></>,
  place: <path fillRule="evenodd" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />,
  source: <path fillRule="evenodd" d="M3 4h14v14h2V8h2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm3 3v4h8V7Zm0 6v2h8v-2Zm0 3.5V18h5v-1.5Z" />,
};
const KINDS = ["person", "party", "organization", "group", "place", "source"] as const;
const TYPES = ["allied", "opposed", "criticizes", "funds", "member"] as const;

function Tie({ l }: { l: Line }) {
  const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1) || 1, ux = (l.x2 - l.x1) / len, uy = (l.y2 - l.y1) / len;
  // Member of / part of: two thin strokes 3px apart, no arrow.
  if (l.type === "member") return <>{[-1.5, 1.5].map((o) => <line key={o} className="rvpn-tie member" x1={l.x1 - uy * o} y1={l.y1 + ux * o} x2={l.x2 - uy * o} y2={l.y2 + ux * o} />)}</>;
  // A bent line (the whole web): level out of each node, one curve between, level into the arrowhead.
  if (l.via && "lane" in l.via) {
    // Out to its lane, round the corner, straight along the lane, round the corner, back in.
    const x = l.via.lane, o = Math.sign(x - l.x1) * TURN, s = Math.sign(l.y2 - l.y1) * TURN, end = l.x2 + Math.sign(o) * 9;
    return <><path className={`rvpn-tie ${l.type}`} d={`M${l.x1} ${l.y1}H${x - o}Q${x} ${l.y1} ${x} ${l.y1 + s}V${l.y2 - s}Q${x} ${l.y2} ${x - o} ${l.y2}H${end}`} /><path className="rvpn-arrow" d={`M${l.x2} ${l.y2}L${end} ${l.y2 + 4.5}L${end} ${l.y2 - 4.5}Z`} /></>;
  }
  if (l.via) {
    const dir = Math.sign(l.x2 - l.via.s2) || 1, end = l.x2 - dir * 9;
    return <><path className={`rvpn-tie ${l.type}`} d={`M${l.x1} ${l.y1}H${l.via.s1}C${l.via.c} ${l.y1} ${l.via.c} ${l.y2} ${l.via.s2} ${l.y2}H${end}`} /><path className="rvpn-arrow" d={`M${l.x2} ${l.y2}L${end} ${l.y2 + 4.5}L${end} ${l.y2 - 4.5}Z`} /></>;
  }
  // The arrowhead sits at the system acted on; the line stops at its base.
  const bx = l.x2 - ux * 9, by = l.y2 - uy * 9;
  return <><line className={`rvpn-tie ${l.type}`} x1={l.x1} y1={l.y1} x2={bx} y2={by} /><path className="rvpn-arrow" d={`M${l.x2} ${l.y2}L${bx - uy * 4.5} ${by + ux * 4.5}L${bx + uy * 4.5} ${by - ux * 4.5}Z`} /></>;
}
// A name wraps across tspans; the zero-size space between them keeps it one name ("Catherine Blakespear") for assistive tech.
function Box({ n }: { n: Node }) {
  const cx = n.x + n.w / 2, icon = KIND_ICON[n.kind], top = n.y + (n.h - (icon ? 20 : 0) - n.lines.length * 18) / 2;
  return (
    <>
      <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="12" />
      {icon && <svg x={cx - 8} y={top} width="16" height="16" viewBox="0 0 24 24">{icon}</svg>}
      <text x={cx} y={top + (icon ? 33 : 13)}>{n.lines.map((line, i) => <tspan key={i} x={cx} dy={i ? 18 : 0}>{line}{i < n.lines.length - 1 && <tspan className="rvpn-sp"> </tspan>}</tspan>)}</text>
    </>
  );
}

/** One drawing with its key. `here` is the system whose page this is: its node is drawn but is not a link. `more` replaces the "{n} more in the list" caption where the page shows no list. */
export function Web({ lang, d, label, here, more, className }: { lang: Lang; d: Drawing; label: string; here?: string; more?: (n: number) => ReactNode; className: string }) {
  const w = words(lang), kinds = KINDS.filter((k) => d.nodes.some((n) => n.kind === k)), types = TYPES.filter((t) => d.lines.some((l) => l.type === t));
  return (
    <div className={`rvpn-web ${className}`}>
      <svg viewBox={`0 0 ${d.w} ${d.h}`} width={d.w} height={d.h} role="group" aria-label={label}>
        <g aria-hidden="true">{d.lines.map((l, i) => <Tie key={i} l={l} />)}</g>
        {tabOrder(d).map((n) => {
          const name = `${n.s.name[lang]}, ${w.kind[n.kind as keyof typeof w.kind] ?? w.kind.other}`, cls = n.mid ? "rvpn-node mid" : "rvpn-node";
          return n.s.id === here
            ? <g key={n.s.id} className={cls} role="img" aria-label={name}><Box n={n} /></g>
            : <Link key={n.s.id} href={systemUrl(lang, n.s)} className={cls} aria-label={name}><Box n={n} /></Link>;
        })}
      </svg>
      <ul className="rvpn-key ds-body-small" role="list">
        {types.map((t) => <li key={t}><svg viewBox="0 0 40 12" width="40" height="12" aria-hidden="true"><Tie l={{ x1: 1, y1: 6, x2: 39, y2: 6, type: t } as Line} /></svg>{w.key[t]}</li>)}
        {kinds.map((k) => <li key={k}><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="rvpn-kind">{KIND_ICON[k]}</svg>{w.kind[k]}</li>)}
      </ul>
      {d.left > 0 && <p className="ds-body-small ds-variant">{more ? more(d.left) : w.moreInList.replace("{n}", String(d.left))}</p>}
    </div>
  );
}
