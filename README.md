# rodmjay.com

Rod Johnson's personal site: a Next.js 15 static export (`output: 'export'`), served by Azure Static Web Apps (Free).
Decision and the ordered cutover checklist: [docs/adr/0002-azure-static-web-apps.md](docs/adr/0002-azure-static-web-apps.md).

**Branches:** `main` is the Next.js source and deploys to production; `next` deploys to the named preview environment
"staging". Pull requests into `main` build and test only (the required `build` check). GitHub Pages serves the frozen
`pages-legacy` branch until DNS moves (docs/adr/0002); the root `CNAME` stays until Pages is retired.

## Layout

- `src/app/(en)` and `src/app/(es)` are the two root layouts, one per language, so `<html lang>` is right in the HTML
  (`en`, `es-419`). Inside each, route groups own their pages: `(home)` (home and privacy), `(blog)`, `(recipes)`.
- `src/zones/` holds each section's components: `shell` (header, nav, footer, mounted once), `home`, `resume` (the
  form), `blog`, `recipes`. `src/zones/routes.tsx` builds every page in both languages.
- `src/lib/` runs at build time only: the dictionaries and checks (`site.mjs`), the blog (`blog.mjs`), the recipes
  (`recipes.mjs`), twins for the language menu (`routes.mjs`).
- `public/` is copied as is: the design system (`ds/`), `site.css`, `blog/blog.css`, `recipes/recipes.css`, blog
  images (`blog/media/`), recipe photos (`recipes/images/`), `robots.txt`, `staticwebapp.config.json`.
- Every in-app link is a Next `<Link>`, and the header lives in the root layout, so moving between pages never
  reloads or jumps. Switching language is a full load (the other root layout), as before.

## Copy (EN and es-419, usted)

`i18n/en.json` and `i18n/es.json` hold every fixed word. Both must have the same keys: the build fails on a missing one.

## Build and test

```sh
npm ci
npm run build        # next build, then scripts/postbuild.mjs tidies and checks out/
SHOULD_SRC=<clone of rodmjay/should> npm run build   # the same, plus the Should page at out/should/
node scripts/sites.mjs altura <clone of rodmjay/altura>   # a project site at out/altura/ (same for the others)
npm run test:urls    # every URL the Pages site served still exists in out/
npm run test:e2e     # Playwright: axe (WCAG 2.1 AA) at 1280 and 375 in EN and ES, plus click-through with no reload
```

## Blog (markdown, $0)

- Posts live in `_content/posts/en/<slug>.md` and `_content/posts/es/<slug>.md`, tied by the same `id` in the front
  matter (title, dek ≤180 characters, date, tags, cover and cover_alt, toc, draft). Tags and their EN/ES names:
  `_content/tags.yml`. Images: `public/blog/media/` (served at `/blog/media/`).
- `src/lib/blog.mjs` keeps the rules and rendering of the old build script: markdown-it and Shiki at build time, RSS per
  language at `/blog/feed.xml` and `/es/blog/feed.xml`, `sitemap.xml`, hreflang. Designer's spec:
  design/specs/rodmjay-blog.md.
- The build fails on: a live post without its twin, an image or `<svg role="img">` without alt text, an unknown tag, a
  dek over 180 characters, or Spanish in the "tú" form (the site uses usted).
- A post goes live only when both languages say `draft: false`. Drafts build as noindex pages and stay out of the feeds
  and the sitemap; the index lists them as samples only while nothing is live. `BLOG_DRAFTS=0` leaves them out.
- Editor: the Payload CMS admin (Software Architect owns it; psh ADR 0058). The blog builds from the CMS (`CMS_SOURCE=payload`, `CMS_API`); unset `CMS_SOURCE` to fall back to the markdown in `_content/`.
- **Moving to Payload CMS** (docs/adr/0003, psh ADR 0058). With the repo variables `CMS_SOURCE=payload` and
  `CMS_API=https://<cms host>`, `scripts/cms-snapshot.mjs` fetches the published posts, tags and media before
  `next build` (into `.cms/snapshot.json` and `public/blog/media/`), and `src/lib/blog-source.mjs` hands them to the
  same rules and rendering. Unset, the markdown above is the source. Publishing in the CMS runs this workflow on main.
  `tests/cms-parity.mjs` proves both sources give the same site (see the ADR). Sveltia retired 11/24.

## RVP System news (staging only)

- `/rvp/` (news home), `/rvp/systems/` and `/rvp/systems/<slug>/`, and the same under `/es/rvp/`: the stories the RPV
  classifier has read and a page for each system in them (a person, organization, party or place). Its own shell
  (`src/rvp/news/Layout.tsx`, `public/rvpn.css`); Designer's spec is design/specs/rvp-news.md in the personal workspace.
- Built only where `RVP_NEWS_ON=1` (the `.news.tsx` files; staging and pull-request checks). The pages profile named
  people from the news, so production waits for Compliance, Security and Rod's yes, then the repo variable
  `RVP_NEWS_LIVE=1`. Where they're built, `scripts/postbuild.mjs` turns the `/rvp/` and `/es/rvp/` redirects into the
  news home; every other old `/rvp/…` address still goes to the personality test.
- Data: read live, in the browser (docs/adr/0006). `src/rvp/news/feed.ts` GETs the `rvp-feed` function
  (`src/lib/rvp-feed.mjs`) and `data.ts` `load()` reads its answer; only what the database marks published is in it, so
  a database change shows within about a minute with no build. A story is a reference (headline, outlet, date, link),
  never the article's text; a quote is shown only as the speaker's own words, in its original language. A record the
  browser can't resolve is left out. Tests use `tests/fixtures/rvp-feed.json` (`npm run test:rvp-news`); `npm run
  check:rvp-feed` reads the live feed strictly. One built page serves every system: `/systems/?s=<name>`.
- The web of systems ("Connections" on each system page): inline SVG drawn from the feed
  (`src/rvp/news/weblayout.ts` places the nodes, `Web.tsx` draws them). A line is a recorded relation (backed, opposed,
  criticized, funded) or a membership with a source; appearing in the same story is listed in words only. Every node
  is a Next `<Link>`, so a click walks the web page to page. The layout checks itself (no node over another, no line
  under a node, no line shorter than 24px) and fails the build if a drawing breaks that; take that to Designer.
- Never on these pages: scores, confidence numbers, the word "hypocrisy", photos or logos.

## Recipes

- Read at build time only from the `public-recipes` Edge Function (`RECIPES_API`, GET, `?lang=en|es`). Until it returns
  rows, the build uses the six sample dishes in `_content/recipes/sample.json`.
- Two switches (repo variables in CI): `RECIPES_LIVE=1` adds "Recipes" to the nav; `RECIPES_APPROVED=1` removes the
  Sample chip and the noindex and adds the recipes to the sitemap, together.
- The build fails on a recipe without both languages, Spanish that isn't usted, alcohol, coffee or tea, a private
  section ("For Rod", health numbers), or, once approved, an `[ES TODO` placeholder.
- **Tags and filters** (Designer's spec, "Update 2026-11-26", and the staging review). When any row carries `facets`
  ({group, key, tag, label, sort}; groups course, dish, occasion, season, cuisine, main, diet in that order), tag pages are
  `/recipes/tag/<group>-<key>/` (one per value, sibling chips of the same group, "Combine filters"), the recipe page lists
  its tags (8, then "Show all tags"), and the index filters in the browser (`src/zones/recipes/RecipeBrowser.tsx`): OR
  inside a group, AND across groups, `?tags=season:summer,occasion:christmas`, one `pushState` per change, dimmed chips
  for no matches. Course and Dish lead as a larger block (56px chips); the other groups sit under "More filters", open on
  desktop and collapsed in the phone "Filter" sheet. Values follow the catalog's `sort` (alphabetical when it's null);
  cuisine and main stay alphabetical in each language. Every control has a 48px hit area with the 32px chip look kept
  (a transparent border on chips, an invisible `::before` on buttons). A value on only one recipe gets a tag page but no
  chip. Filtered views are the same static page: canonical `/recipes/`, and the head script (`src/lib/langscript.mjs`)
  adds a robots noindex when `?tags=` is present; the tag pages are the indexable ones (sitemap once approved). Without
  script the chips are links to the tag pages. With no facets anywhere, the old section tags (`tags`) drive the tag pages
  as before. The build fails on an unknown group, a bad key, EN and ES rows with different tags, or a banned word in a
  tag label. `e2e/recipes.spec.ts` covers it (fixture counts skip on live-feed builds; the "live data:" tests always run).
- Photos are self-hosted: `python3 scripts/recipe-images.py <folder> <slug>…` writes WebP at 1600 and 800 px (never
  wider than the source) and a JPEG fallback into `public/recipes/images/`. Dish photos only.

## Accounts (personality test)

- `/signin/`, `/dashboard/` (and `/es/…`), the result page's "Save my result" card and the header's "Sign in" /
  "Dashboard" link (`src/account/`; ADR 0004 and 0005; Designer's rvp-accounts.md and site-roles.md). The browser talks
  only to the `rvp-account` Edge Function and keeps the session in sessionStorage.
- Built only where `ACCOUNTS_ON=1` and `NEXT_PUBLIC_ACCOUNTS_ON=1` (staging and checks; production after the reviews,
  Rod's yes and the repo variable `ACCOUNTS_LIVE=1`). The pages are `page.acct.tsx`; everything the always-built pages
  use comes through `src/account/gate.ts`, which next.config swaps for nulls when off, so no account code ships.
- Never an automatic save: a signed-in visitor taps "Save to my dashboard". `tests/consent-hashes.mjs` pins the sha256
  of every consent wording the page shows to the one the function records (`npm run test:consent`).
- The test moved from `/rvp/` to `/personality-test/` and `/es/test-de-personalidad/` (Rod 11/26), then to `/es/personality-test/` for Spanish (PR Person and Designer 11/27); every old path 301s.

## Design system

`public/ds/` is a stripped public copy of the shared design system (rod brand, self-hosted fonts), stamped with its
version in `public/ds/VERSION`; the build refuses a copy that isn't the pinned version in `src/lib/ds-version.mjs`.
A bump is one command: `DS_SRC=<the design system's git URL> scripts/sync-design-system.sh <version>`.

## Security headers

`public/staticwebapp.config.json` sends a strict Content-Security-Policy (`script-src 'self'`, `style-src 'self'`, no
inline or eval code; `connect-src` only the site and the Supabase functions host for the resume form;
`frame-ancestors 'none'`), HSTS (`max-age=31536000; includeSubDomains`, no preload), `X-Frame-Options: DENY`, `nosniff`
and `strict-origin-when-cross-origin`.
- Next's static export writes inline `<script>`s; `scripts/postbuild.mjs` moves them into content-addressed files in
  `/_next/static/inline/` and fails the build on anything the CSP would block (inline script, style attribute or
  `<style>`, `on*` handler, `javascript:` URL). Use a class, never `style={…}`, in server-rendered markup. Shiki's
  token colors are classes (`.shk-*` in `blog/blog.css`).
- `/should/` is Product Manager's Should page (repo rodmjay/should), copied byte-identical by `scripts/should.mjs` after
  postbuild (CI checks out rodmjay/should's main; locally set `SHOULD_SRC`). It has inline scripts, so it gets its own
  CSP: `script-src 'self'` plus a sha256 hash of each inline script, computed at build; `style-src 'self'` with
  `style-src-attr 'none'`. A `<style>` block, a style attribute, an `on*` handler, a `javascript:` URL or a script from
  another origin fails the build, naming Product Manager (the owner) to fix it in rodmjay/should. Exception: the demo's
  compiled Svelte bundle still writes style attributes at run time, so `/should/demo/*` keeps `style-src 'self'
  'unsafe-inline'` until Product Manager rebuilds it (the build log says when it can go). `/should/demo/*`
  paths that aren't real files get the demo's SPA shell; the Pages-only root `404.html` isn't copied.
  `e2e/should.spec.ts` checks it; postbuild's guards skip `out/should/`.
- The project sites GitHub Pages served under the custom domain (`/altura/`, `/agentic-squared/`, `/agency-squared/`,
  `/moodboard/`; rodmjay.github.io/<name>/ still 301s here) come in the same way: `scripts/sites.mjs` is the one
  copier (`scripts/should.mjs` calls it for `/should/`). CI fetches each repo at the sha in the repo variable
  `PROJECT_REFS` (JSON, one full sha per site), copies it byte-identical (agency-squared, a Next.js export, is built
  from that commit first) and gives it its own path-scoped CSP: inline scripts by hash, and only the relaxations its
  `SITES` entry names (Google Fonts for altura and agency-squared, altura's Google Form endpoint, moodboard's `<style>`
  by hash, style attributes for moodboard and agency-squared). Anything else the CSP would block fails the build,
  naming the site's owner. `e2e/projects.spec.ts` loads each one and fails on any CSP violation. `/family-trust/` is
  not served.
- `tests/serve.mjs` sends the same headers, and `e2e/csp.spec.ts` fails on any CSP violation. `BASE_URL=<host> npm run
  test:e2e` runs the whole suite against a deployed site (the one test that would send a real request is skipped).

## Deploy

`.github/workflows/azure-swa.yml`: on push to `next` it builds, runs the tests, logs in to Azure with OIDC, fetches the
app's deployment token at run time (masked) and deploys `out/`. Repo variables: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`,
`AZURE_SUBSCRIPTION_ID`, `AZURE_SWA_NAME`, `AZURE_SWA_RESOURCE_GROUP`. The old Pages build (`blog.yml`) is gone.
