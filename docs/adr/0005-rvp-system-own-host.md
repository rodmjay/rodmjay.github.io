# 0005. RVP System's news pages on their own host, rvp.squared.pro

Date: 2026-12-04. Status: **accepted** (Rod 12/4: "publish" at the real address, after Security's production check;
Compliance reviews after launch). Deciders: Rod, Software Architect. Look: Designer (design/specs/rvp-news.md, unchanged).
Infrastructure: psh ADR 0068 (`rvp.tf`: a Free Static Web App, the `rvp` CNAME in the squared.pro zone, its certificate).

## Context

The news pages (src/rvp/news) were built inside rodmjay.com at /rvp/ and shown only on staging. RVP System is a
product of its own with its own address. rodmjay.com's Static Web App is on the Free tier, both of its two custom
domains are used, and it serves the whole personal site, so the new host can't be a third name on that app.

## Decision

- **A second build of the same code.** `npm run build:rvp-site` (RVP_SITE=1) compiles only the `.site.tsx` routes:
  the news home at `/`, `/systems/`, `/systems/<slug>/` and the same under `/es/`. The pages, data and Spanish are the
  ones staging shows; only the base path and the host in each page's canonical address differ (src/rvp/news/data.ts).
- **Nothing of the personal site in the upload.** scripts/rvp-site.mjs keeps the pages, their code, the design
  system's style sheet and fonts and the product's style sheet, and writes this host's own staticwebapp.config.json:
  the same security headers, `connect-src 'self'` (the pages call nothing), no routes from rodmjay.com.
- **Its own Static Web App (Free, $0)** with one custom domain. .github/workflows/rvp-site.yml deploys from `main`
  only, with an identity of its own that is trusted from `main` alone and can read this one app and list its
  deployment token (psh ADR 0068). The personal site's identity, which `next` can use, has no access to it.
- **Not indexed yet.** Every page answers `X-Robots-Tag: noindex` and carries the robots meta. Lifting both, and a
  sitemap, wait for Compliance's review and Rod's word.
- **The test and the privacy page stay on rodmjay.com.** The header's "Take the test" and the footer's privacy link
  are full links there. The pages set nothing but the language choice in localStorage.
- **Staging is unchanged:** rodmjay.com's `next` preview keeps the pages at /rvp/. rodmjay.com production keeps its
  old /rvp/ redirects to the test (RVP_NEWS_LIVE stays unset).

## Consequences

- Superseded by 0006 (12/5, the pages read a live feed): two builds read one snapshot (src/rvp/news/db.json on `main`). What merges to `main` is what goes public: a batch
  that must stay on staging keeps its snapshot out of `main` until its own yes.
- shortcut: a static second build of one repo. When RVP System moves to the shared SaaS kit with accounts (DECISIONS
  12/2), it becomes its own app at the same address and this build goes away; the URLs here are the ones to keep.
- Not done: a privacy page and a correction or contact path on rvp.squared.pro itself (Compliance, row 0fdef998),
  skew carry between deploys, an icon of its own (the personal site's favicon is used).
