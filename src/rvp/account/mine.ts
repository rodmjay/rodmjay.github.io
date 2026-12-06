"use client";
// The signed-in person's latest scores, for ordering their stories (docs/adr/0007). Null while accounts are off (RVP_ACCOUNTS is
// inlined at build, so the call below is never made there), while signed out, or with no saved result.
import { useEffect, useState } from "react";
import { getSession, isMe, me, SESSION_EVENT, type Lang, type Scores } from "./api";
import { ACCOUNTS } from "./flag";


export function useMyScores(lang: Lang): Scores | null {
  const [scores, setScores] = useState<Scores | null>(null);
  useEffect(() => {
    if (!ACCOUNTS) return;
    let live = true;
    const read = () => {
      if (!getSession()) { setScores(null); return; }
      void me(lang).then((r) => { if (live) setScores(isMe(r) && r.results[0] ? r.results[0].scores : null); });
    };
    read();
    window.addEventListener(SESSION_EVENT, read);
    return () => { live = false; window.removeEventListener(SESSION_EVENT, read); };
  }, [lang]);
  return scores;
}
