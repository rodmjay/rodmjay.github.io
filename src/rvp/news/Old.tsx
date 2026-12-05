"use client";
// A system's address from before the pages read live data (/systems/<name>/, docs/adr/0006) lands on the 404, which
// forwards it to the one systems page, in the same language and with its #anchor.
import { useEffect } from "react";

export function Old() {
  useEffect(() => { const m = /^\/(es\/)?systems\/([a-z0-9-]+)\/?$/.exec(location.pathname); if (m) location.replace(`/${m[1] ?? ""}systems/?s=${m[2]}${location.hash}`); }, []);
  return null;
}
