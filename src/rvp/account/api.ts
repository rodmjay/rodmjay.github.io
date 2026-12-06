// The browser side of RVP test accounts on rvp.squared.pro (docs/adr/0007). It talks only to the rvp-account Edge Function on
// rpv-classifier: the browser holds no Supabase key and never calls /auth/v1. The session lives in this tab's sessionStorage,
// never localStorage (Security MUST 5): closing the tab signs the person out. Nothing here runs unless RVP_ACCOUNTS=1 at build.
import { BANKS } from "../data";
import { codeKey, decode, score } from "../engine";
import { RVP_ACCOUNT_API } from "../../lib/rvp-feed.mjs";

export const API = RVP_ACCOUNT_API;
const KEY = "rvp:session";
/** The fragment (#v=…&a=…) this tab already saved, so a second tap or a reload never saves the same take twice. */
const SAVED_KEY = "rvp:saved";
/** Fired on window whenever this tab signs in or out, so the header link changes without a reload. */
export const SESSION_EVENT = "rvp:session";

export type Lang = "en" | "es";
export type Session = { access_token: string; refresh_token: string; expires_at: number };
export type Scores = Record<string, number>;
export type Saved = { id: string; taken_at: string; bank_version: string; code: string; secondary: string | null; scores: Scores };
export type Me = { ok: true; profile: { email: string; lang: string; created_at: string }; results: Saved[] };
type Reply = { ok?: boolean; error?: string; [k: string]: unknown };

const store = {
  get(k: string) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string | null) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* this tab only */ } },
};
export function getSession(): Session | null {
  try {
    const s = JSON.parse(store.get(KEY) ?? "null");
    return s && typeof s.access_token === "string" && typeof s.refresh_token === "string" ? s : null;
  } catch { return null; }
}
export function setSession(s: Session | null) {
  store.set(KEY, s ? JSON.stringify(s) : null);
  if (!s) store.set(SAVED_KEY, null);
  try { window.dispatchEvent(new Event(SESSION_EVENT)); } catch { /* no window */ }
}
export const savedFragment = () => store.get(SAVED_KEY);

/** What is sent for a result: the scores the page already shows, never the answers (ADR 0007). Null for a fragment that doesn't read. */
export function resultOf(fragment: string) {
  const got = decode(BANKS, fragment.startsWith("#") ? fragment : `#${fragment}`);
  if (!got) return null;
  const r = score(got.bank, got.answers);
  const scores: Scores = {};
  for (const d of r.dims) for (const f of d.ranked) scores[f.facet] = Math.round(f.score);
  return { bank_version: got.bank.version, code: codeKey(r.code), secondary: codeKey(r.secondary), scores };
}

/** One POST to the function. Network trouble comes back as {ok:false, error:"network"}, never a throw. */
async function post(body: object, token?: string): Promise<{ status: number; json: Reply }> {
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
    let json: Reply = {};
    try { json = await r.json(); } catch { /* empty or not JSON */ }
    return { status: r.status, json };
  } catch {
    return { status: 0, json: { ok: false, error: "network" } };
  }
}

/** start (a new account) and login always answer the same {ok:true}; `t` is the time since the form was drawn. */
export const requestCode = (action: "start" | "login", lang: Lang, email: string, hp: string, t: number) =>
  post({ action, lang, email, hp, t }).then((r) => r.json);

/** The 8-digit code, with the result when it makes a new account. On success the session is kept for this tab. */
export async function verify(lang: Lang, email: string, code: string, fragment?: string): Promise<"ok" | "code" | "network"> {
  const result = fragment ? resultOf(fragment) : null;
  const { status, json } = await post({ action: "verify", lang, email, code, ...(result ? { result } : {}) });
  const s = json.session as Session | undefined;
  if (json.ok && s?.access_token) {
    setSession(s);
    if (json.saved && fragment) store.set(SAVED_KEY, fragment.replace(/^#/, ""));
    return "ok";
  }
  return status === 0 || status >= 500 ? "network" : "code";
}

let refreshing: Promise<boolean> | null = null;
async function refresh(): Promise<boolean> {
  const s = getSession();
  if (!s) return false;
  refreshing ||= post({ action: "refresh", refresh_token: s.refresh_token }).then(({ json }) => {
    const n = json.session as Session | undefined;
    if (json.ok && n?.access_token) { setSession(n); return true; }
    return false;
  }).finally(() => { refreshing = null; });
  return refreshing;
}

/** A signed-in action. A 401 gets one refresh and one retry; after that the person is signed out ({error:"signin"}). */
export async function call(action: string, lang: Lang, body: object = {}): Promise<Reply> {
  let s = getSession();
  if (!s) return { ok: false, error: "signin" };
  if (s.expires_at && s.expires_at * 1000 - Date.now() < 30_000 && (await refresh())) s = getSession()!;
  let r = await post({ action, lang, ...body }, s.access_token);
  if (r.status === 401 && (await refresh())) r = await post({ action, lang, ...body }, getSession()!.access_token);
  if (r.status === 401) { setSession(null); return { ok: false, error: "signin" }; }
  return r.json;
}

export const me = (lang: Lang) => call("me", lang) as Promise<Me | Reply>;
export const isMe = (r: unknown): r is Me => !!r && (r as Me).ok === true && !!(r as Me).profile;

/** Save one more result on the signed-in account. */
export async function saveResult(lang: Lang, fragment: string): Promise<Reply> {
  const result = resultOf(fragment);
  if (!result) return { ok: false, error: "invalid" };
  const r = await call("save", lang, { result });
  if (r.ok) store.set(SAVED_KEY, fragment.replace(/^#/, ""));
  return r;
}
export async function signOut(lang: Lang, everywhere = false) {
  await call("signout", lang, { everywhere }).catch(() => null);
  setSession(null);
}
/** Delete the account and every result (a code from the last 5 minutes, then the word). "fresh" means: ask for a new code first. */
export async function deleteAccount(lang: Lang, typed: string): Promise<"ok" | "fresh" | "confirm" | "error"> {
  const r = await call("delete", lang, { confirm: typed.trim() });
  if (r.ok) { setSession(null); return "ok"; }
  return r.error === "fresh" || r.error === "confirm" ? r.error : "error";
}
export const exportAccount = (lang: Lang) => call("export", lang);

export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
