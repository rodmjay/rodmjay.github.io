"use client";
// White paper download: the resume form's pattern (honeypot, timing, rate limit, 24-hour link) without the lookup
// consent or the manual review (Rod 12/23: a free download). Posts to the whitepaper-request Edge Function.
// On localhost, ?mock=ok|rate|err fakes the reply for the preview and the tests.
import Link from "next/link";
import { useRef, useState } from "react";

const API = "https://ibrovaaqbddkhqsmadqk.supabase.co/functions/v1/whitepaper-request";
type T = Record<string, string>;
type Reply = { ok?: boolean; url?: string; error?: string; retry_minutes?: number };
const FIELDS = [
  { name: "name", type: "text", auto: "name", required: true },
  { name: "email", type: "email", auto: "email", required: true },
  { name: "company", type: "text", auto: "organization" },
  { name: "role", type: "text", auto: "organization-title" },
] as const;
type Field = (typeof FIELDS)[number]["name"];

export function PaperForm({ lang, paper, privacyHref, t }: { lang: string; paper: string; privacyHref: string; t: T }) {
  const started = useRef(Date.now());
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const doneTitle = useRef<HTMLHeadingElement>(null);
  const [tried, setTried] = useState(false);
  const [errs, setErrs] = useState<Partial<Record<Field, string>>>({});
  const [sending, setSending] = useState<number | null>(null);
  const [banner, setBanner] = useState("");
  const [done, setDone] = useState<{ url: string; minHeight: number } | null>(null);

  const value = (n: string) => ((form.current?.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "");
  const checkOne = (n: Field, v = value(n)) =>
    n === "name" ? (v.trim() ? "" : t.errName) : n === "email" ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : t.errEmail) : "";

  function reply(): Promise<Reply> {
    const mock = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get("mock");
    if (mock) return new Promise((r) => setTimeout(() => r(mock === "ok" ? { ok: true, url: "#mock-download" } : mock === "rate" ? { ok: false, error: "rate_limited", retry_minutes: 12 } : { ok: false, error: "server" }), 600));
    return fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      paper, name: value("name").trim(), email: value("email").trim(), company: value("company").trim() || null, role: value("role").trim() || null,
      consent: (form.current!.elements.namedItem("consent") as HTMLInputElement).checked, hp: value("website"), t: started.current,
      lang: lang.indexOf("es") === 0 ? "es" : "en",
    }) }).then((r) => r.json());
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    setBanner("");
    const next = { name: checkOne("name"), email: checkOne("email") };
    setErrs(next);
    const bad = (["name", "email"] as const).find((n) => next[n]);
    if (bad) { (form.current!.elements.namedItem(bad) as HTMLInputElement).focus(); return; }
    setSending(btn.current?.offsetWidth ?? null);
    reply().then((res) => {
      if (!res || !res.ok || !res.url) throw res;
      setDone({ url: res.url, minHeight: box.current?.offsetHeight ?? 0 });
      requestAnimationFrame(() => doneTitle.current?.focus());
    }).catch((res: Reply) => {
      setBanner(res && res.error === "rate_limited" ? t.rateLimited.replace("{n}", String(res.retry_minutes || 60)) : t.serverError);
    }).then(() => setSending(null));
  }

  return (
    <div className="rbox ds-card outlined" ref={box} style={done ? { minHeight: done.minHeight } : undefined}>
      <form ref={form} noValidate onSubmit={onSubmit} hidden={!!done}>
        <div className="rgrid">
          {FIELDS.map((f) => {
            const id = `rf-${f.name}`, err = errs[f.name];
            return (
              <div key={f.name} className="ds-field">
                <label htmlFor={id}>{t[f.name]}</label>
                <input className="ds-input" id={id} name={f.name} type={f.type} autoComplete={f.auto} required={"required" in f}
                  aria-describedby={`${id}-err`} aria-invalid={err ? true : undefined}
                  // Re-check while typing, not on blur: a blur that hides an error moves the button away from a click.
                  onInput={(e) => { const v = e.currentTarget.value; if (tried && (f.name === "name" || f.name === "email")) setErrs((p) => ({ ...p, [f.name]: checkOne(f.name, v) })); }} />
                <p className="ds-supporting" id={`${id}-err`} hidden={!err}>{err}</p>
              </div>
            );
          })}
        </div>
        <div className="hp" aria-hidden="true"><label htmlFor="rf-website">{t.honeypot}</label><input id="rf-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
        <div className="ds-field consent"><label className="ds-check"><input type="checkbox" id="rf-consent" name="consent" /> {t.consent}</label></div>
        <div className="ds-banner error" id="rf-banner" role="alert" hidden={!banner}><p>{banner}</p></div>
        <button className="ds-btn" type="submit" id="rf-submit" ref={btn} disabled={sending !== null} style={sending ? { width: sending } : undefined}>
          {sending !== null ? t.sending : t.submit}
        </button>
        <p className="ds-supporting">{t.note} <Link href={privacyHref}>{t.privacyLink}</Link></p>
      </form>
      <div className="rdone" role="status" hidden={!done}>
        <svg className="rcheck" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" /><path d="M10 16.5l4 4 8-9" /></svg>
        <h3 className="ds-title-medium" tabIndex={-1} ref={doneTitle}>{t.doneTitle}</h3>
        <p className="ds-body-medium ds-variant">{t.doneBody}</p>
        <a className="ds-btn" id="rdone-link" href={done?.url ?? "#"} download>{t.download}</a>
      </div>
    </div>
  );
}
