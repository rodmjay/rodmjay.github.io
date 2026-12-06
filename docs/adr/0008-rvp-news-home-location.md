# ADR 0008: The RVP news home by place (Local, State, Country) from an approximate location, and "For you"

Status: accepted (Software Architect, 2026-12-05; Orchestrator go for Rod, 2026-12-05). Builds after ADR 0007's accounts launch. Reviews before anything ships:
Security (the lookup and what is logged), Compliance (a line in the privacy text and the data credit), Designer (the
home), DBA (place tags on stories, the lookup tables). Rod, 2026-12-05 (DECISIONS): a Google News-style home with Local,
State and Country levels from the visitor's approximate location, and "For you" from the test once someone has an account.

## Context

- The home is one list of stories, newest first, read live from `rvp-feed` (ADR 0006). With an account, ADR 0007 orders
  it by the person's result, in the browser.
- Stories have no place tags. Systems do have kinds (state, country) and memberships (the California State Legislature
  is part of California), which is where most place tags can come from.
- rvp.squared.pro is a static site on Azure Static Web Apps: it has no server of its own that sees the visitor's IP, and
  Static Web Apps gives pages no location header. The feed's Edge Function host does see the IP (`cf-connecting-ip`).

## Decision

1. **A lookup function, `rvp-where`, on rpv-classifier.** GET, no parameters, no auth. It reads the IP from
   `cf-connecting-ip`, asks the database for the place, and answers `{country, state, metro}`: ISO 3166 codes and a
   metro code with its name, each null when unknown. The answer is `no-store`. The IP is used for that one query and
   never stored, logged or returned; the function logs nothing. It is called only when the browser has no place saved.
2. **Offline data, no third-party lookup.** DB-IP's IP to City Lite (CC BY 4.0, monthly, no account) is loaded by DBA
   into a `geo` schema as ranges (`inet` start and end, country, region, latitude, longitude), merged where neighbors
   agree, US at city detail and elsewhere at country and region detail. The metro is the nearest US metropolitan area
   (Census CBSA centroids, public domain) within 80 km of the range's point; outside the US it is null. Reachable only
   through one function that the service role can execute. CC BY needs a credit: "IP location by DB-IP.com", linked, in
   the footer of pages that use it.
3. **The browser keeps the place.** The answer is saved in localStorage (`rvp:place`), so the lookup runs once per
   browser. "Change location" lets the person pick a country, a state and a metro from lists the feed publishes, or
   "Don't use a location", which is saved too and stops the lookup. Nothing about the place is sent anywhere else.
4. **Place tags on stories (DBA; rpv 0013).** Each story and system in the feed carries `country` (ISO alpha-2), `region`
   (ISO 3166-2) and `locality`, null when unknown. Until DBA loads the CBSA table, `locality` is the first principal city of
   the CBSA title as written ('Louisville'); with the table DBA adds `locality_cbsa`, matched from those names, and the
   site and the lookup match on that code only. One place per story: the most specific one, and the levels above it are implied (a US-CA story is in the
   State section for California and the Country section for the US).
5. **The home (Designer).** Top stories (newest), then For you (ADR 0007's order, only with an account and a result), then
   Local, State and Country sections for the saved place, each the newest stories tagged at that level. A story may appear
   in more than one section. No place, no place sections.

## Options considered

| Option | Why not |
|---|---|
| A third-party IP lookup API from the browser | Sends the visitor's IP to another company; Rod asked for no third-party lookup. |
| MaxMind GeoLite2 | Needs an account, a license key and its EULA (Rod's sign-up), and weekly refreshes; DB-IP Lite needs none. |
| The browser's Geolocation API | Asks for precise location with a permission prompt; more than Local/State/Country needs. Kept as a possible "Use my exact location" later. |
| Ask everyone to pick a place | No auto default; the picker exists anyway as "Change location". |

## Security's conditions (12/5, before the visitor side ships)

- The place comes from the request at the edge: `rvp-where` reads the address only from the platform's
  `cf-connecting-ip` header, never from the body, a parameter or anything the page sends.
- No third-party lookup, from the browser or the server: the page talks only to `rvp-where`, which asks only our own
  database.
- Nothing is stored: no IP or place in any table or log of ours. The place lives only in the visitor's own browser.
- Security reviews the function, the `geo` lookup's grants and the page before `RVP_PLACES` is set on main.

## Privacy and logging

The visitor's IP reaches Supabase for the feed already; `rvp-where` adds one more request from the same browser, once.
Our code stores and logs nothing, but Supabase's own platform request logs record function calls with request metadata
for their retention period, as they do for the feed. The privacy text says so plainly (Compliance).

## Cost

None new: a small table in rpv-classifier's database (tens of MB after merging; DBA confirms), one function, one monthly
load. No account, no key, no money, so nothing here needs Rod.

## Rollout

1. DBA: the `geo` tables and lookup function, the CBSA table, the monthly load (a registered routine), place tags in the
   feed.
2. Software Architect: `rvp-where`, the site's place store and picker, the sections behind `RVP_PLACES` (on in pull-request
   builds, off on main until the reviews pass).
3. Security reviews the function and the logging; Compliance the privacy line and the credit; Designer the home.
4. The function deploy joins the next go-live paste.
