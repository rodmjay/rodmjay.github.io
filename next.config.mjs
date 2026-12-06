// rodmjay.com: a static export (docs/adr/0002). `out/` is the whole site, served by Azure Static
// Web Apps Free. No server: no API routes, no rewrites, no image optimizer.
import { RVP_FEED } from "./src/lib/rvp-feed.mjs";

/** @type {import('next').NextConfig} */
export default {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
  // RVP System's pages run in the browser (docs/adr/0006): they need the feed's address and which host they are built for.
  env: { NEXT_PUBLIC_RVP_FEED: RVP_FEED, RVP_SITE: process.env.RVP_SITE ?? "" },
  // One 404 for both languages, outside the two root layouts (app/global-not-found.tsx).
  experimental: { globalNotFound: true },
  // SITE_BUILD_ID pins Next's build id (it's random otherwise), so two builds of the same content are byte-identical:
  // tests/cms-parity.mjs builds from the markdown and from the CMS and compares every file (docs/adr/0003).
  generateBuildId: async () => process.env.SITE_BUILD_ID || null,
  // RVP (the news, the test and later its sign-in, docs/adr/0005-0007) lives only on rvp.squared.pro: its routes are
  // .site.tsx files, compiled only in the RVP site build (RVP_SITE=1), and the personal site never builds any of it.
  // Two entries on purpose: Next's app loader mishandles a list of one.
  pageExtensions: process.env.RVP_SITE === "1" ? ["site.tsx", "site.ts"] : ["tsx", "ts", "jsx", "js"],
};
