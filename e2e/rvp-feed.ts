// RVP System's pages read their data in the browser (docs/adr/0006). In these tests the feed's address answers
// tests/fixtures/rvp-feed.json, a feed as of 2026-12-05, so what the pages show is pinned and no test calls Supabase.
import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { RVP_FEED } from "../src/lib/rvp-feed.mjs";
import type { Feed } from "../src/rvp/news/data";

export const fixture = (): Feed => JSON.parse(readFileSync("tests/fixtures/rvp-feed.json", "utf8"));
/** Answers the feed for this page: the fixture, another feed, or a failure (a status). */
export const serveFeed = (page: Page, feed: Feed | number = fixture()) =>
  page.route(RVP_FEED, (r) => (typeof feed === "number" ? r.fulfill({ status: feed, headers: { "access-control-allow-origin": "*" }, body: "" })
    : r.fulfill({ json: feed, headers: { "access-control-allow-origin": "*" } })));
/** Opens a page and waits until it shows its data (or an error), not the "Loading" frame. */
export async function go(page: Page, path: string) {
  const res = await page.goto(path);
  await page.locator("main:not([aria-busy])").waitFor();
  return res;
}
