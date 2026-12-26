// The RVP news RSS feeds' addresses (Rod 12/9): `node --test tests/rvp-rss.test.ts`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RVP_RSS, rssRoutes } from "../src/lib/rvp-feed.mjs";

test("each language's feed address is a temporary redirect to the rvp-rss function, nothing else", () => {
  assert.deepEqual(rssRoutes("https://x.supabase.co/functions/v1/rvp-rss"), [
    { route: "/feed.xml", redirect: "https://x.supabase.co/functions/v1/rvp-rss?lang=en", statusCode: 302 },
    { route: "/es/feed.xml", redirect: "https://x.supabase.co/functions/v1/rvp-rss?lang=es", statusCode: 302 },
  ]);
  assert.match(RVP_RSS, /^https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/rvp-rss$/);
});
