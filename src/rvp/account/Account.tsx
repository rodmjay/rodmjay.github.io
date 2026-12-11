"use client";
// /account/ and /es/account/ on rvp.squared.pro (docs/adr/0007; Designer's rvp-accounts.md screens 3 and 4, moved here).
// Signed out: email, then the code (login). Signed in: the saved results, "Download my data", "Delete my account" and
// "Sign out". Delete and download need a code from the last 5 minutes: when the function says "fresh", the page asks for a new
// code in place and then retries. Delete also needs the word typed (DELETE / BORRAR) and removes the account and every result.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { archetypeByKey, rvpUrl } from "../data";
import { deleteAccount, emailOk, exportAccount, fill, getSession, isMe, me, requestCode, signOut, SESSION_EVENT, type Lang, type Me } from "./api";
import { CodeStep } from "./CodeStep";
import { BusyButton, ErrorLine, type S } from "./ui";
import { SIGNUP } from "./flag";
import { Interests } from "./Follow";

type View = "loading" | "signin" | "code" | "home" | "fresh" | "deleted" | "offline";

export function Account({ lang, s }: { lang: Lang; s: S }) {
  const [view, setView] = useState<View>("loading");
  const [m, setM] = useState<Me | null>(null);
  const [email, setEmail] = useState("");
  const [word, setWord] = useState("");
  const [err, setErr] = useState<{ email?: string; word?: string; banner?: string }>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const after = useRef<"delete" | "export">("delete");
  const opened = useRef(Date.now());
  const main = useRef<HTMLDivElement>(null);
  const focus = () => requestAnimationFrame(() => (main.current?.querySelector("h1, h2") as HTMLElement | null)?.focus());
  const confirmWord = lang === "es" ? "BORRAR" : "DELETE";

  async function load() {
    if (!getSession()) { setView("signin"); return; }
    const r = await me(lang);
    if (isMe(r)) { setM(r); setNote(""); setView("home"); } else setView((r as { error?: string }).error === "network" ? "offline" : "signin");
  }
  useEffect(() => { void load(); const on = () => void load(); window.addEventListener(SESSION_EVENT, on); return () => window.removeEventListener(SESSION_EVENT, on); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function askCode(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!emailOk(email.trim())) { setErr({ email: s.errEmail }); return; }
    setErr({}); setBusy(true);
    const hp = (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>("input[name=website]")?.value ?? "";
    await requestCode("login", lang, email.trim(), hp, Date.now() - opened.current);
    setBusy(false); setView("code");
  }
  /** The fresh-code step: it sends the code itself (Security 12/6), then delete or download runs again once it's typed. */
  async function fresh() {
    setView("fresh");
    await requestCode("login", lang, m?.profile.email ?? "", "", Date.now() - opened.current);
  }
  async function download() {
    after.current = "export";
    const r = await exportAccount(lang);
    if (r.error === "fresh") { await fresh(); return; }
    if (!r.ok) { setErr({ banner: s.serverError }); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }));
    a.download = "rvp-account.json"; a.click(); URL.revokeObjectURL(a.href);
    setNote(s.downloaded);
  }
  async function remove(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy) return;
    if (word.trim() !== confirmWord) { setErr({ word: fill(s.errWord, { word: confirmWord }) }); return; }
    after.current = "delete"; setBusy(true);
    const r = await deleteAccount(lang, word);
    setBusy(false);
    if (r === "ok") { setView("deleted"); focus(); return; }
    if (r === "fresh") { await fresh(); return; }
    setErr({ banner: s.serverError });
  }
  const say = (t: string) => <div className="ds-banner error" role="alert"><p>{t}</p></div>;

  if (view === "loading") return <div className="acct-page" aria-busy="true"><div className="acct-hold" /></div>;
  if (view === "deleted") {
    return (
      <div className="acct-page" ref={main}>
        <h1 className="ds-headline-large" tabIndex={-1}>{s.deletedTitle}</h1>
        <p className="ds-body-large">{s.deletedLine}</p>
        <p><Link href={lang === "es" ? "/es/" : "/"} className="ds-btn text">{s.backToNews}</Link></p>
      </div>
    );
  }
  if (view === "offline") {
    return (
      <div className="acct-page" ref={main}>
        <h1 className="ds-headline-large" tabIndex={-1}>{s.accountTitle}</h1>
        <div className="ds-banner error" role="alert"><p>{s.networkError}</p></div>
        <p><button type="button" className="ds-btn" onClick={() => { setView("loading"); void load(); }}>{s.retry}</button></p>
      </div>
    );
  }
  if (view === "signin" || view === "code") {
    return (
      <div className="acct-page" ref={main}>
        <h1 className="ds-headline-large" tabIndex={-1}>{s.signinTitle}</h1>
        {note ? <p className="ds-body-large" role="status">{note}</p> : null}
        {view === "signin" ? (
          <form className="acct-form" noValidate onSubmit={askCode}>
            <p className="ds-body-large">{s.signinLine}</p>
            {!SIGNUP && <div className="ds-banner" role="status"><p>{s.signupClosed}</p></div>}
            <div className="ds-field">
              <label htmlFor="acct-email">{s.email}</label>
              <input className="ds-input" id="acct-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                aria-invalid={err.email ? true : undefined} aria-describedby="acct-email-err" />
              <ErrorLine id="acct-email-err" text={err.email ?? ""} />
            </div>
            <div className="hp" aria-hidden="true"><label htmlFor="acct-website">{s.honeypot}</label><input id="acct-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
            <BusyButton busy={busy}>{s.sendCode}</BusyButton>
            <p className="ds-body-small ds-variant">{s.noAccountYet} <Link href={rvpUrl(lang, "")}>{s.takeTest}</Link></p>
          </form>
        ) : (
          <CodeStep lang={lang} s={s} email={email.trim()} path="login" intro={s.codeSent} submitLabel={s.signIn}
            onVerified={() => void load()} onChangeEmail={() => setView("signin")} />
        )}
      </div>
    );
  }
  if (view === "fresh") {
    return (
      <div className="acct-page" ref={main}>
        <h1 className="ds-headline-large" tabIndex={-1}>{s.freshTitle}</h1>
        <p className="ds-body-large">{s.freshLine}</p>
        <CodeStep lang={lang} s={s} email={m?.profile.email ?? ""} path="login" intro={s.codeSent} submitLabel={s.continue}
          onVerified={() => { setView("home"); void (after.current === "delete" ? remove() : download()); }} />
      </div>
    );
  }
  return (
    <div className="acct-page" ref={main}>
      <h1 className="ds-headline-large" tabIndex={-1}>{s.accountTitle}</h1>
      <p className="ds-body-medium ds-variant">{fill(s.signedInAs, { email: m?.profile.email ?? "" })}</p>
      {err.banner ? say(err.banner) : null}
      <section aria-labelledby="acct-results">
        <h2 className="ds-title-large" id="acct-results">{s.resultsTitle}</h2>
        {m?.results.length ? (
          <ul className="acct-takes" role="list">
            {m.results.map((r) => { const a = archetypeByKey(r.code); return (
              <li key={r.id} className="ds-body-large">{a ? <Link href={rvpUrl(lang, a.slug)}>{a.name[lang]}</Link> : r.code}
                <span className="ds-body-small ds-variant"> · {new Date(r.taken_at).toLocaleDateString(lang === "es" ? "es-419" : "en-US", { dateStyle: "medium" })}</span></li>
            ); })}
          </ul>
        ) : <p className="ds-body-large">{s.noResults} <Link href={rvpUrl(lang, "take")}>{s.takeTest}</Link></p>}
        <p className="ds-body-medium ds-variant">{s.usedFor}</p>
      </section>
      <Interests lang={lang} s={s} />
      <section aria-labelledby="acct-data">
        <h2 className="ds-title-large" id="acct-data">{s.dataTitle}</h2>
        <p><button type="button" className="ds-btn outlined" onClick={() => void download()}>{s.download}</button></p>
        {note ? <p className="ds-body-medium" role="status">{note}</p> : null}
      </section>
      <section aria-labelledby="acct-delete">
        <h2 className="ds-title-large" id="acct-delete">{s.deleteAccount}</h2>
        <form className="acct-form" noValidate onSubmit={remove}>
          <p className="ds-body-large">{s.deleteLine}</p>
          <div className="ds-field">
            <label htmlFor="acct-word">{fill(s.typeWord, { word: confirmWord })}</label>
            <input className="ds-input" id="acct-word" type="text" autoComplete="off" value={word} onChange={(e) => setWord(e.target.value)}
              aria-invalid={err.word ? true : undefined} aria-describedby="acct-word-err" />
            <ErrorLine id="acct-word-err" text={err.word ?? ""} />
          </div>
          <BusyButton busy={busy} className="ds-btn outlined acct-danger">{s.deleteAccount}</BusyButton>
        </form>
      </section>
      <p><button type="button" className="ds-btn text" onClick={async () => { await signOut(lang); setM(null); setNote(s.signedOutNote); setView("signin"); focus(); }}>{s.signOut}</button></p>
    </div>
  );
}
