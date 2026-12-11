"use client";
// "Keep this result" under the result on rvp.squared.pro (docs/adr/0007; Designer's rvp-accounts.md screens 1 and 2). The result
// always shows first; this card only decides what sits under it, and changes in place.
// - Signed out: email, "I'm 18 or older" (new accounts only; Rod 12/5: accounts are 18+), "Email me a code". The same card swaps to "Already have an account? Sign in" (same fields). Either way the
//   code step sends this result with the code, and only then is anything stored (Rod 12/5: creating the account is when it's saved).
// - Signed in: never an automatic save. One tap, "Keep this result", saves it to the account.
// The email is kept in this tab's sessionStorage only while the card is open, so "Terms" and back finds it as it was.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { emailOk, getSession, requestCode, saveResult, savedFragment, SESSION_EVENT, type Lang } from "./api";
import { CodeStep } from "./CodeStep";
import { BusyButton, CHECK, ErrorLine, Icon, type S } from "./ui";
import { SIGNUP } from "./flag";

type View = "loading" | "form" | "code" | "tap" | "done" | "line";
const DRAFT = "rvp:draft";

export function SaveCard({ lang, s, accountHref, termsHref }: { lang: Lang; s: S; accountHref: string; termsHref: string }) {
  const [view, setView] = useState<View>("loading");
  const [mode, setMode] = useState<"new" | "login">("new");
  const [email, setEmail] = useState("");
  const [adult, setAdult] = useState(false);
  const [err, setErr] = useState<{ email?: string; age?: string; banner?: string }>({});
  const ageBox = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const opened = useRef(Date.now());
  const fragment = useRef("");
  const emailInput = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    fragment.current = window.location.hash.replace(/^#/, "");
    try { const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null"); if (d) { setEmail(String(d.email ?? "")); if (d.mode === "login") setMode("login"); } } catch { /* fine */ }
    const pick = () => setView((v) => (v === "loading" || v === "form" || v === "tap" || v === "line"
      ? (getSession() ? (savedFragment() === fragment.current ? "line" : "tap") : "form") : v));
    pick();
    window.addEventListener(SESSION_EVENT, pick);
    return () => window.removeEventListener(SESSION_EVENT, pick);
  }, []);
  useEffect(() => {
    if (view === "loading") return;
    try { if (email || mode === "login") sessionStorage.setItem(DRAFT, JSON.stringify({ email, mode })); else sessionStorage.removeItem(DRAFT); } catch { /* fine */ }
  }, [email, mode, view]);

  const focusHeading = () => requestAnimationFrame(() => (card.current?.querySelector("h2, .acct-check") as HTMLElement | null)?.focus());
  const clearDraft = () => { try { sessionStorage.removeItem(DRAFT); } catch { /* fine */ } };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!emailOk(email.trim())) { setErr({ email: s.errEmail }); emailInput.current?.focus(); return; }
    if (mode === "new" && !adult) { setErr({ age: s.errAge }); ageBox.current?.focus(); return; }
    setErr({}); setBusy(true);
    const hp = (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>("input[name=website]")?.value ?? "";
    const r = await requestCode(mode === "new" ? "start" : "login", lang, email.trim(), hp, Date.now() - opened.current);
    setBusy(false);
    if (r.ok === false) { setErr({ banner: s.serverError }); return; }
    setView("code");
  }
  function verified() { clearDraft(); setView(savedFragment() === fragment.current ? "done" : "tap"); focusHeading(); }
  async function tap() {
    if (busy) return;
    setBusy(true); setErr({});
    const r = await saveResult(lang, fragment.current);
    setBusy(false);
    if (r.ok) { setView("line"); focusHeading(); return; }
    if (r.error === "signin") { setView("form"); setErr({ banner: s.signedOutTry }); return; }
    setErr({ banner: r.error === "limit" ? s.saveLimit : s.saveFailed });
  }
  const swap = (to: "new" | "login") => { setMode(to); setErr({}); focusHeading(); };
  const say = (t: string) => <div className="ds-banner error" role="alert"><p>{t}</p></div>;

  if (view === "loading") return <section className="ds-card outlined acct-card acct-save" aria-busy="true"><div className="acct-hold" /></section>;
  if (view === "line") {
    return (
      <section className="acct-saved-line" ref={card}>
        <p className="ds-body-large acct-check" tabIndex={-1} role="status"><Icon d={CHECK} /> <span>{s.savedLine}</span> <Link href={accountHref}>{s.viewAccount}</Link></p>
      </section>
    );
  }
  return (
    <section className="ds-card outlined acct-card acct-save" ref={card}>
      {view === "form" && (
        <form className="acct-form" noValidate onSubmit={onSubmit}>
          <h2 className="ds-title-large" tabIndex={-1}>{mode === "new" ? s.saveTitle : s.signinTitle}</h2>
          <p className="ds-body-large">{mode === "new" ? s.saveLede : s.signinLine}</p>
          {!SIGNUP && <div className="ds-banner" role="status"><p>{s.signupClosed}</p></div>}
          <div className="ds-field">
            <label htmlFor="acct-email">{s.email}</label>
            <input ref={emailInput} className="ds-input" id="acct-email" name="email" type="email" autoComplete="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} aria-invalid={err.email ? true : undefined} aria-describedby="acct-email-err" />
            <ErrorLine id="acct-email-err" text={err.email ?? ""} />
          </div>
          {mode === "new" && (
            <div className="acct-age">
              <label className="acct-age-row" htmlFor="acct-age">
                <input ref={ageBox} type="checkbox" id="acct-age" name="age" required aria-required="true" checked={adult}
                  aria-invalid={err.age ? true : undefined} aria-describedby="acct-age-err"
                  onChange={(e) => { setAdult(e.target.checked); if (e.target.checked) setErr((x) => ({ ...x, age: undefined })); }} />
                <span className="ds-body-medium">{s.ageLabel}</span>
              </label>
              <ErrorLine id="acct-age-err" text={err.age ?? ""} />
            </div>
          )}
          <div className="hp" aria-hidden="true"><label htmlFor="acct-website">{s.honeypot}</label><input id="acct-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
          {err.banner ? say(err.banner) : null}
          <BusyButton busy={busy}>{s.sendCode}</BusyButton>
          <p className="ds-body-small ds-variant">{s.whatWeKeep} <Link href={termsHref}>{s.termsLink}</Link></p>
          <p className="acct-line">
            <button type="button" className="ds-btn text acct-inline-btn" onClick={() => swap(mode === "new" ? "login" : "new")}>{mode === "new" ? s.haveAccount : s.newAccount}</button>
          </p>
        </form>
      )}
      {view === "code" && (
        <CodeStep lang={lang} s={s} email={email.trim()} path={mode === "new" ? "start" : "login"} intro={s.codeSent} fragment={fragment.current}
          submitLabel={s.keepResult} onVerified={verified} onChangeEmail={() => { setView("form"); requestAnimationFrame(() => emailInput.current?.focus()); }} />
      )}
      {view === "tap" && (
        <div className="acct-step">
          <h2 className="ds-title-large" tabIndex={-1}>{s.saveTitle}</h2>
          <p className="ds-body-large">{s.tapLede}</p>
          {err.banner ? say(err.banner) : null}
          <BusyButton type="button" busy={busy} onClick={tap}>{s.keepResult}</BusyButton>
        </div>
      )}
      {view === "done" && (
        <div className="acct-step">
          <h2 className="ds-title-large acct-check" tabIndex={-1}><Icon d={CHECK} /> <span>{s.saved}</span></h2>
          <p><Link href={accountHref} className="ds-btn">{s.goAccount}</Link></p>
        </div>
      )}
    </section>
  );
}
