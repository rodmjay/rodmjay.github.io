// After `next build` with RVP_SITE=1, before scripts/postbuild.mjs: makes out/ the RVP System site for rvp.squared.pro
// (docs/adr/0005). Next copies all of public/ into out/, so everything that isn't the news pages or what they load is
// removed (the upload must carry nothing of the personal site), and the personal site's staticwebapp.config.json is
// replaced by this host's own: the same security headers, no routes of rodmjay.com.
// Every page answers X-Robots-Tag: noindex until Compliance's review is done and Rod says to index it (DECISIONS 12/4).
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { RVP_ACCOUNT_API, RVP_FEED } from "../src/lib/rvp-feed.mjs";

const OUT = "out";
// The pages (Next writes index.html and its .txt payloads at the top, in es/, systems/, story/ and test/), their code, the design
// system's files they link, the product's style sheet and the 404.
const KEEP = new Set(["_next", "es", "systems", "story", "test", "account", "terms", "rvp-account.css", "ds", "rvpn.css", "index.html", "index.txt", "404.html", "favicon.ico"]);
const DS_KEEP = new Set(["rvp.css", "fonts.css", "fonts"]);
if (process.env.RVP_ACCOUNTS !== "1") KEEP.delete("rvp-account.css"); // accounts off: not even its style sheet ships
for (const name of readdirSync(OUT)) if (!KEEP.has(name) && !/^__next\..*\.txt$/.test(name)) rmSync(join(OUT, name), { recursive: true, force: true });
for (const name of readdirSync(join(OUT, "ds"))) if (!DS_KEEP.has(name)) rmSync(join(OUT, "ds", name), { recursive: true, force: true });

// The product's own mark, icons and social cards (design/specs/rvp-news.md), replacing the personal site's favicon.
cpSync("src/rvp/brand", join(OUT, "brand"), { recursive: true });
cpSync("src/rvp/brand/favicon.ico", join(OUT, "favicon.ico"));

const site = JSON.parse(readFileSync("public/staticwebapp.config.json", "utf8"));
const headers = { ...site.globalHeaders, "X-Robots-Tag": "noindex" };
// These pages call one address: the feed they read their data from (docs/adr/0006). No other host.
if (!/^https:\/\/[a-z0-9.-]+\/[\w/.-]+$/.test(RVP_FEED)) throw new Error(`rvp-site: the feed address ${RVP_FEED} must be a plain https URL`);
// With accounts on (ADR 0007) the account function is the one other address, named exactly.
const CALLS = [RVP_FEED, ...(process.env.RVP_ACCOUNTS === "1" ? [RVP_ACCOUNT_API] : [])];
headers["Content-Security-Policy"] = headers["Content-Security-Policy"].replace(/connect-src [^;]*/, `connect-src 'self' ${CALLS.join(" ")}`);
if (/https?:\/\//.test(CALLS.reduce((c, u) => c.replace(u, ""), headers["Content-Security-Policy"]))) throw new Error("rvp-site: the CSP names a host other than the feed and the account function");
// Pictures are hot-linked, never copied (rpv 0040): Commons portraits and each outlet's own preview image, from hosts that
// change every ingest, so img-src takes any https image (Security 12/7). Images run no code; scripts, calls and frames
// stay self-only. No referrer, so an outlet sees a picture load, not which page of ours asked for it.
headers["Content-Security-Policy"] = headers["Content-Security-Policy"].replace(/img-src [^;]*/, "img-src 'self' data: https:");
headers["Referrer-Policy"] = "no-referrer";
writeFileSync(join(OUT, "staticwebapp.config.json"), `${JSON.stringify({ trailingSlash: "auto", responseOverrides: site.responseOverrides, globalHeaders: headers,
  mimeTypes: { ".woff2": "font/woff2" } }, null, 2)}\n`);
// Crawlers may fetch the pages, so they see the noindex header; there is no sitemap while the pages aren't indexed.
writeFileSync(join(OUT, "robots.txt"), "User-agent: *\nAllow: /\n");

// Nothing of the personal site or of staging: no /rvp/ path, and every page names this host as its own.
const bad = [];
(function walk(dir) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name);
    if (name.isDirectory()) { if (p !== join(OUT, "_next")) walk(p); continue; }
    if (!name.name.endsWith(".html") || name.name === "404.html") continue;
    const html = readFileSync(p, "utf8");
    if (/href="\/(es\/)?rvp\//.test(html)) bad.push(`${p}: a link to /rvp/`);
    if (!html.includes('rel="canonical" href="https://rvp.squared.pro/')) bad.push(`${p}: the canonical address isn't on rvp.squared.pro`);
  }
})(OUT);
for (const d of ["rvp", "es/rvp", "blog", "recipes", "should", "img"]) if (existsSync(join(OUT, d))) bad.push(`out/${d} is in the RVP site`);
if (bad.length) { console.error(`rvp-site:\n${bad.join("\n")}`); process.exit(1); }
console.log("rvp-site: out/ holds only the RVP System pages");
