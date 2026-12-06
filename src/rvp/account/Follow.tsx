"use client";
// Saved interests (Batch 27, rvp 0036). Rod 12/5: "they can just go to the system page and click a heart or a follow button ...
// that's all we need for now." One tap, reversible, no reload; each tap is a dated row on the account and the account function
// derives what is followed now. Interest is attention, not agreement: nothing here touches scores or ordering.
// shortcut: systems only; topics get the same button once the topics table has rows (now they are value_terms keys).
import Link from "next/link";
import { useEffect, useState } from "react";
import { call, fill, getSession, SESSION_EVENT, type Lang } from "./api";
import { systemById, systemUrl, newsUrl } from "../news/data";
import { useFeed } from "../news/feed";
import { Icon, type S } from "./ui";

type Mine = { systems: string[]; topics: string[] };
let mine: Promise<Mine | null> | null = null;
/** What this account follows, read once per tab and again after a change. Null while the account function can't answer it. */
function interests(lang: Lang): Promise<Mine | null> {
  mine ??= call("interests", lang).then((r) => (r.ok ? { systems: (r.systems as string[]) ?? [], topics: (r.topics as string[]) ?? [] } : null));
  return mine;
}
async function setFollow(lang: Lang, system: string, follow: boolean) {
  const r = await call("follow", lang, { system, follow });
  mine = null;
  return r.ok === true;
}
/** Re-reads on sign in or out; "off" when the account function doesn't answer interests yet. */
function useMine(lang: Lang): Mine | null | "off" | "out" {
  const [m, setM] = useState<Mine | null | "off" | "out">(null);
  useEffect(() => {
    let live = true;
    const read = () => { if (!getSession()) { mine = null; setM("out"); return; } void interests(lang).then((r) => { if (live) setM(r ?? "off"); }); };
    read();
    window.addEventListener(SESSION_EVENT, read);
    return () => { live = false; window.removeEventListener(SESSION_EVENT, read); };
  }, [lang]);
  return m;
}

/** Ids this account follows (systems and topics together), for the news home's "For you" section; null when signed out or not answered. */
export function useFollowed(lang: Lang): string[] | null {
  const m = useMine(lang);
  return m && typeof m === "object" ? [...m.systems, ...m.topics] : null;
}

const HEART = "M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z";
const HEART_ON = "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z";
const account = (lang: Lang) => (lang === "es" ? "/es/account/" : "/account/");
type W = { follow: string; following: string; signInToFollow: string; followSoon: string; followError: string };

/** The Follow button under a system's name. Signed out it is a link to sign in (no interests without an account, Rod 12/5). */
export function Follow({ lang, system, w }: { lang: Lang; system: string; w: W }) {
  const m = useMine(lang), [on, setOn] = useState<boolean | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => { if (m && typeof m === "object") setOn(m.systems.includes(system)); }, [m, system]);
  if (m === "out") return <p><Link className="ds-btn outlined" href={account(lang)}><Icon d={HEART} className="ds-icon" /> {w.signInToFollow}</Link></p>;
  if (m === "off") return <p className="ds-body-small ds-variant">{w.followSoon}</p>;
  if (on === null) return null;
  const tap = async () => {
    if (busy) return;
    setBusy(true); setErr(""); setOn(!on); // shows at once; put back if the save fails
    if (!(await setFollow(lang, system, !on))) { setOn(on); setErr(w.followError); }
    setBusy(false);
  };
  return (
    <p>
      <button type="button" className={`ds-btn ${on ? "tonal" : "outlined"}`} aria-pressed={on} onClick={() => void tap()}>
        <Icon d={on ? HEART_ON : HEART} className="ds-icon" /> {on ? w.following : w.follow}
      </button>
      {err ? <span className="ds-body-small error" role="alert"> {err}</span> : null}
    </p>
  );
}

/** "Following" on the account page: each followed system by name, with one-tap unfollow. Hidden until the function answers. */
export function Interests({ lang, s }: { lang: Lang; s: S }) {
  const m = useMine(lang), feed = useFeed("account"), [gone, setGone] = useState<string[]>([]);
  if (!m || typeof m !== "object") return null;
  const list = m.systems.filter((id) => !gone.includes(id)).map(systemById).filter((x) => x !== null);
  return (
    <section aria-labelledby="acct-interests">
      <h2 className="ds-title-large" id="acct-interests">{s.interestsTitle}</h2>
      {feed.state === "ready" && list.length ? (
        <ul className="acct-takes" role="list">
          {list.map((x) => (
            <li key={x.id} className="ds-body-large"><Link href={systemUrl(lang, x)}>{x.name[lang]}</Link>{" "}
              <button type="button" className="ds-btn text" onClick={async () => { setGone((g) => [...g, x.id]); if (!(await setFollow(lang, x.id, false))) setGone((g) => g.filter((i) => i !== x.id)); }}>
                {fill(s.unfollow, { name: x.name[lang] })}
              </button></li>
          ))}
        </ul>
      ) : feed.state === "ready" || !m.systems.length ? (
        <p className="ds-body-large">{s.interestsNone} <Link href={newsUrl(lang, "systems")}>{s.interestsBrowse}</Link></p>
      ) : null}
    </section>
  );
}
