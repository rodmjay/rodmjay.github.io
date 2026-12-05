// The live data (docs/adr/0006): one GET to the feed function, read into data.ts. Moving between pages reuses what is
// loaded; a page opened more than a minute after the last read asks again, so a database change shows with no deploy.
import { useEffect, useState } from "react";
import { load, type Feed } from "./data";

const FEED = process.env.NEXT_PUBLIC_RVP_FEED ?? "", FRESH = 60_000;
let at = 0, last: Feed | null = null, pending: Promise<void> | null = null;

function read(): Promise<void> {
  pending ??= fetch(FEED, { headers: { accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`RVP news: the feed answered ${r.status}`))))
    .then((feed: Feed) => {
      if (feed?.v !== 1 || !feed.db || !feed.words) throw new Error("RVP news: the feed isn't {v: 1, db, words}");
      try {
        const bad = load(feed);
        if (bad.length) console.warn(`RVP news: left out ${bad.length} record(s): ${bad.join("; ")}`);
      } catch (e) {
        if (last) load(last); // a feed that can't be read at all: back to the one on screen
        throw e;
      }
      last = feed;
      at = Date.now();
    })
    .finally(() => { pending = null; });
  return pending;
}

/** "ready" once a feed has loaded, and from then on even if a later read fails. `key` changes with the address. */
export function useFeed(key: string): { state: "loading" | "error" | "ready"; retry: () => void } {
  const [, drawn] = useState(0), [failed, setFailed] = useState(false), [tries, setTries] = useState(0);
  useEffect(() => {
    if (Date.now() - at < FRESH) return;
    let on = true;
    read().then(() => { if (on) { setFailed(false); drawn((n) => n + 1); } }, (e) => { console.error(e); if (on) setFailed(true); });
    return () => { on = false; };
  }, [key, tries]);
  return { state: at ? "ready" : failed ? "error" : "loading", retry: () => { setFailed(false); setTries((n) => n + 1); } };
}
