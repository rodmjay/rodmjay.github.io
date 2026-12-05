// `npm run check:rvp-feed [url]`: reads the live RVP feed (or the one at `url`) the way the tests read the fixture,
// strictly, and fails on anything the pages would have to leave out (docs/adr/0006). For Database Administrator after
// a publish, and for anyone asking "is what is live clean?". Reads only; needs no key.
import { RVP_FEED } from "../src/lib/rvp-feed.mjs";
import { load, STORIES, SYSTEMS } from "../src/rvp/news/data.ts";

const url = process.argv[2] || RVP_FEED, res = await fetch(url, { headers: { accept: "application/json" } });
if (!res.ok) { console.error(`rvp-feed-check: ${url} answered ${res.status}`); process.exit(1); }
const feed = await res.json();
if (feed?.v !== 1 || !feed.db || !feed.words) { console.error("rvp-feed-check: not {v: 1, db, words}"); process.exit(1); }
try { load(feed, true); } catch (e) { console.error(`rvp-feed-check: ${e.message.split("; ").join("\n  ")}`); process.exit(1); }
console.log(`rvp-feed-check: clean (${STORIES.length} stories, ${SYSTEMS.length} systems)`);
