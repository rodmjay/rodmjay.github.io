# 0006. RVP System reads its data live

Date: 2026-12-05. Status: **accepted** (Rod 12/5: "It has to be data driven ... I am just expecting you to just be
updating the database"). Deciders: Rod, Software Architect. Feed SQL and the published flag: Database Administrator.
Look: Designer (the loaded pages are unchanged; three new states below). Replaces the data part of 0005.

## Context

The news pages were built from two files in this repo, `db.json` and `words.json`, exported by hand from the RPV
classifier. A new batch needed an export, a pull request into `next`, a staging check, a second pull request into
`main` with new file hashes pinned in the workflow, and a deploy. Rod wants a database update to be the whole job.

## Decision

1. **The pages read one feed in the browser.** `src/rvp/news/feed.ts` GETs `RVP_FEED` (`src/lib/rvp-feed.mjs`), the
   `rvp-feed` Edge Function on the classifier's Supabase project. It answers `{v: 1, db, words}`: `db` is the
   classifier's rows, `words` our headlines, display names and Spanish. `data.ts` `load()` turns that into what the
   pages draw. No data file is in this repo any more, and no build reads data.
2. **The gate is in the database.** The function returns only what Database Administrator has marked published, after
   its fact check. The workflow's hash pins are gone. Security reviews the function and its SQL once, not each batch.
3. **One built page serves every system.** A system's address is `/systems/?s=<name>` (`/rvp/systems/?s=` on staging).
   A system added to the database has its page at once. The old `/systems/<name>/` addresses forward there from the
   404 page (`Old.tsx`). The home and the index are still their own pages, and moving between them stays a Next
   `<Link>` with no reload.
4. **A record the browser can't resolve is left out, never drawn half-made.** There is no build to fail, so `load()`
   drops a row that names an id that isn't in the feed, a story without a headline or an https link, and a tie whose
   end isn't a full date; a missing Spanish text shows the English. Each is reported in the console. The tests and
   `npm run check:rvp-feed` read strictly: any such problem is an error. Database Administrator's publish step checks
   the same rules before a row is published.
5. **Freshness.** A feed is reused while moving between pages and asked again once it is a minute old; the function's
   answer is cached for a minute. A database change is on the site within about a minute, with no deploy.
6. **Each host's policy names the feed and nothing else.** On rvp.squared.pro `connect-src` is `'self'` plus the feed's
   exact address (`scripts/rvp-site.mjs`). On rodmjay.com the site's policy gains the same one address, and only in
   builds that include the news pages (staging and checks; `scripts/postbuild.mjs`). A copy per news route was tried
   first and took the host's config file past its 20 KB limit (2026-12-05).
   Every page stays `noindex`.

New states (Designer): while the feed is on its way, the page's frame and "Loading…"; if it can't be reached, one
sentence and "Try again"; a name that isn't in the feed, the 404's words.

## Options considered

| Option | Why not |
|---|---|
| Build-time feed (`getFeed`, personal ADR 0004) with a rebuild on every change | Still a deploy per change, and a new system waits for it. |
| Built pages for known systems plus a host fallback for new ones | Static Web Apps route rules answer before files, so a fallback on `/systems/*` would also catch the built pages and their payloads; two ways to reach a system page. |
| The browser calling the database's REST API with the public key | Opens the whole REST surface to browsers; the function exposes exactly one answer. |
| A built copy of the feed as a fallback when the function is down | It would keep showing a statement after it was unpublished. |

## Consequences

- The pages need JavaScript and the feed: with the function down they show the error line, not the news.
- A system page's address changed; its tab title is set in the browser. The pages are `noindex`, so no search result
  depended on either.
- Tests run on `tests/fixtures/rvp-feed.json` (a feed as of 12/5): the data tests load it, the browser tests answer the
  feed's address with it. Nothing in CI calls Supabase.
- `next` is now staging for code only. There is no staged data: what is published is on both hosts.
- shortcut: the whole feed in one answer (about 120 kB today, far less compressed). Past roughly 1 MB, split it: the
  home's stories first, one system's rows on demand.
- shortcut: the function's limit is per instance, in memory. Put it behind a CDN or a real limiter if traffic grows.
- Not done: the Held / Reversed / Untested rows. A system with a tested value pair shows no comparison line until they
  are built, and the publish check keeps such a pair out.
- Power order (DECISIONS 2026-12-05; rpv 0011): each system in the feed carries `power_order`, its rank (1 = most power),
  and the site uses it only as the default system order. power_order in the public feed lets anyone reading the feed
  rebuild the power ranking, though not the score. This is accepted until Rod publishes the score; the score never enters
  the feed.
