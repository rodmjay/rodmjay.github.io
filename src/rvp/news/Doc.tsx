// One generic renderer for a system's structured document (rpv 0017, Batch 17): one component per field type, the
// sections in their fixed order, the fields by priority. The page shows every field its schema has ("not found" where
// nothing was fetched); a card shows only the top few with a value, as plain text (it sits inside the card's link).
// It reads only the schema, so a system with just the base schema renders the same way.
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { SECTIONS, docOf, fields, systemById, systemUrl, type FieldType, type Lang, type System } from "./data";
import { words } from "./words";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each value's shape is set by its field type (rpv 0017 schema_field_types)
type P = { lang: Lang; v: any; link: boolean };
const fmt = { en: new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }), es: new Intl.DateTimeFormat("es-419", { dateStyle: "long", timeZone: "UTC" }) };
const day = (lang: Lang, on: string) => fmt[lang].format(new Date(`${on}T00:00:00Z`));
const arr = <T,>(v: T | T[]) => (Array.isArray(v) ? v : [v]);
const commas = (xs: ReactNode[]) => xs.map((x, i) => <Fragment key={i}>{i > 0 && ", "}{x}</Fragment>);
function Ref({ lang, id, link }: { lang: Lang; id: string; link: boolean }) {
  const s = systemById(id);
  if (!s) return null;
  return link && s.hasPage ? <Link href={systemUrl(lang, s)}>{s.name[lang]}</Link> : <>{s.name[lang]}</>;
}

/** Every link off the site opens in a new tab (Batch 29), so the reader keeps their place here. */
export const Ext = (p: { href: string; className?: string; children: ReactNode }) => <a {...p} target="_blank" rel="noopener noreferrer" />;
export const FIELD: Record<FieldType, (p: P) => ReactNode> = {
  text: ({ v }) => arr<string>(v).join(", "),
  amount: ({ lang, v }) => arr<{ n: number; unit: string }>(v).map((a) => `${a.n.toLocaleString(lang === "es" ? "es-419" : "en-US")} ${(words(lang).units as Record<string, string>)[a.unit] ?? a.unit}`).join(", "),
  date: ({ lang, v }) => (typeof v === "string" ? day(lang, v) : [v.from, v.to].map((d) => (d ? day(lang, d) : "")).join(" – ")),
  // The rule is quoted from the law as written, so it stays in English on the Spanish page.
  rule: ({ v, link }) => (link ? <><span lang="en">{v.text}</span><br /><span className="ds-caption">{v.cite}</span></> : <span lang="en">{v.cite}</span>),
  system: ({ lang, v, link }) => <Ref lang={lang} id={v} link={link} />,
  systems: ({ lang, v, link }) => commas(arr<string>(v).map((id) => <Ref key={id} lang={lang} id={id} link={link} />)),
  holders: ({ lang, v, link }) => {
    const offices = arr<{ office: string; holders: { s: string }[] }>(v);
    const who = (o: (typeof offices)[number]) => (o.holders.length ? commas(o.holders.map((h) => <Ref key={h.s} lang={lang} id={h.s} link={link} />)) : words(lang).docNotFound);
    if (!link) return commas(offices.map(who));
    return <ul className="rvpn-plain rvpn-holders">{offices.map((o) => <li key={o.office}><Ref lang={lang} id={o.office} link={false} />: {who(o)}</li>)}</ul>;
  },
  choice: ({ lang, v }) => (words(lang).kind as Record<string, string>)[v] ?? v,
  series: (p) => <Series {...p} />,
};

// A series (rpv 0034): figures over time from the system's own filings. The card shows the latest figure; the page adds
// a small line chart whose label reads every point, so the chart adds nothing a screen reader misses.
type Pt = { on: string; n: number };
const money = (lang: Lang, unit: string, n: number) =>
  new Intl.NumberFormat(lang === "es" ? "es-419" : "en-US", unit === "USD" ? { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 } : { notation: "compact", maximumFractionDigits: 1 }).format(n);
function Series({ lang, v, link }: P) {
  const pts: Pt[] = v?.points ?? [];
  if (!pts.length) return null;
  const fmtN = (n: number) => money(lang, v.unit, n), last = pts[pts.length - 1];
  const latest = `${fmtN(last.n)} (${day(lang, last.on)})`;
  if (!link || pts.length < 2) return latest;
  const W = 160, H = 40, lo = Math.min(0, ...pts.map((x) => x.n)), hi = Math.max(...pts.map((x) => x.n)) || 1;
  const xy = pts.map((x, i) => [(i / (pts.length - 1)) * (W - 8) + 4, H - 4 - ((x.n - lo) / (hi - lo)) * (H - 8)]);
  return (
    <>
      {latest}
      <br />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={pts.map((x) => `${day(lang, x.on)}: ${fmtN(x.n)}`).join("; ")} style={{ color: "var(--md-sys-color-primary)" }}>
        <polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} />
        {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.5} fill="currentColor" />)}
      </svg>
    </>
  );
}

// A field type with no component yet shows its value as plain text, so a schema change never breaks a page (Batch 21).
const plain = (v: unknown): string => (v == null ? "" : typeof v === "object" ? (Array.isArray(v) ? v.map(plain).join(", ") : Object.values(v).map(plain).filter(Boolean).join(" · ")) : String(v));
const show = (type: string, p: P) => (FIELD[type as FieldType] ?? (({ v }: P) => plain(v)))(p);

const label = (lang: Lang, f: { title: string; "x-title-es": string }) => (lang === "es" ? f["x-title-es"] ?? f.title : f.title);

/** The page: each section in order, every field of the schema. */
export function DocView({ lang, s }: { lang: Lang; s: System }) {
  const d = docOf(s);
  if (!d) return null;
  const w = words(lang), all = fields(d);
  return (
    <>
      {SECTIONS.map((sec) => ({ sec, rows: all.filter((x) => x.f["x-section"] === sec.key) })).filter((x) => x.rows.length).map(({ sec, rows }) => (
        <section key={sec.key} className="ds-stack" aria-labelledby={`doc-${sec.key}`}>
          <h2 className="ds-feed-title" id={`doc-${sec.key}`}>{sec[lang]}</h2>
          <dl className="ds-card outlined rvpn-roles rvpn-doc">
            {rows.map(({ key, f, value }) => (
              <div key={key}>
                <dt className="ds-label-large">{label(lang, f)}</dt>
                <dd>
                  {value ? show(f["x-type"], { lang, v: value.v, link: true }) : <span className="ds-variant">{w.docNotFound}</span>}
                  {value?.src && value.on && (
                    <span className="supporting ds-caption">
                      <Ext href={value.src}>{w.docChecked.replace("{source}", new URL(value.src).hostname.replace(/^www\./, "")).replace("{date}", day(lang, value.on))}</Ext>
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  );
}

/** A card's few lines: the top `limit` fields with a value, as "Label: value" text. */
export function DocCard({ lang, s, limit = 3 }: { lang: Lang; s: System; limit?: number }) {
  const d = docOf(s);
  if (!d) return null;
  return <>{fields(d, limit).map(({ key, f, value }, i) => <Fragment key={key}>{i > 0 && " · "}{label(lang, f)}: {show(f["x-type"], { lang, v: value!.v, link: false })}</Fragment>)}</>;
}

/** At a glance (Batch 32): the top five fields with a value from the system's document, as stat tiles. Left out when it has none. */
export function Glance({ lang, s }: { lang: Lang; s: System }) {
  const d = docOf(s), tiles = d ? fields(d).filter((x) => x.value && (x.f["x-type"] as string) !== "image").sort((a, b) => a.f["x-priority"] - b.f["x-priority"]).slice(0, 5) : [];
  if (!tiles.length) return null;
  return (
    <section className="ds-stack" aria-labelledby="glance">
      <h2 className="ds-feed-title" id="glance">{words(lang).glance}</h2>
      <div className="rvpn-tiles">
        {tiles.map(({ key, f, value }) => (
          <div key={key} className="ds-stat"><span className="ds-stat-label">{label(lang, f)}</span><span className="ds-stat-value rvpn-tile">{show(f["x-type"], { lang, v: value!.v, link: true })}</span></div>
        ))}
      </div>
    </section>
  );
}
