import { existsSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { fixture, go, serveFeed } from "./rvp-feed";

// The RVP site build (npm run build:rvp-site; docs/adr/0005): the news pages alone at the root of rvp.squared.pro.
// Skipped against the personal site's build, whose own specs are skipped here in turn by what they look for.
test.skip(!existsSync("out/systems/index.html") || existsSync("out/blog"), "not the RVP site build (RVP_SITE off)");
test.beforeEach(({ page }) => serveFeed(page));
const ACCOUNTS = existsSync("out/account/index.html");

test("systems: power order by default, no score or rank shown, the sort choice is remembered", async ({ page }) => {
  await go(page, "/systems/");
  const sort = page.locator("#systems-sort");
  await expect(sort).toHaveValue("power");
  const first = () => page.locator('section[aria-labelledby="all"]').locator(".headline").allInnerTexts();
  await expect(page.locator("main")).not.toContainText(/\brank\b|\bscore\b/i);
  await sort.selectOption("az");
  await page.reload();
  await expect(page.locator("#systems-sort")).toHaveValue("az");
  const az = await first();
  expect(az.length).toBeGreaterThan(1);
  expect(az).toEqual([...az].sort((x, y) => x.localeCompare(y, "en")));
});

// Batch 31 (Rod 12/6): find a system by search (typos forgiven), by kind chip, from the header on any page; 24 at a time.
test("systems: search, kind chip and header search live in the address; the list pages 24 at a time", async ({ page }) => {
  await go(page, "/systems/");
  const all = page.locator('section[aria-labelledby="all"] li');
  await expect(all).toHaveCount(24);
  const more = page.getByRole("button", { name: "Load more" });
  if (await more.count()) { await more.click(); await expect(all).toHaveCount(48); }
  await page.locator("#systems-q").fill("newsum");
  await expect(page).toHaveURL(/[?&]q=newsum/);
  await expect(page.locator('section[aria-labelledby="all"] .headline').first()).toHaveText("Gavin Newsom");
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "People", exact: true }).click();
  await expect(page).toHaveURL(/[?&]kind=person/);
  await expect(page.locator('section[aria-labelledby="all"] h2')).toHaveText("People");
  await go(page, "/es/");
  await page.getByRole("search").getByRole("searchbox").fill("gavin");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/es\/systems\/\?q=gavin/);
  await expect(page.locator('section[aria-labelledby="all"] .headline').first()).toHaveText("Gavin Newsom");
});

test("rvp site: the news is the home, pages name this host, and nothing points back into the personal site's paths", async ({ page }) => {
  const res = await go(page, "/");
  expect(res?.headers()["x-robots-tag"]).toBe("noindex");
  // The one other address these pages may call is the feed they read their data from.
  // The feed, and with accounts built the account function (docs/adr/0007): no other address.
  expect(res?.headers()["content-security-policy"]).toMatch(ACCOUNTS
    ? /script-src 'self';.*connect-src 'self' https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/rvp-feed https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/rvp-account;/
    : /script-src 'self';.*connect-src 'self' https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/rvp-feed;/);
  await expect(page.locator("h1")).toHaveText("News");
  await expect(page.locator(".rvpn-story")).toHaveCount(9);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://rvp.squared.pro/");
  await expect(page.locator('link[rel="alternate"][hreflang="es-419"]')).toHaveAttribute("href", "https://rvp.squared.pro/es/");
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  await page.locator(".rvpn-links a", { hasText: "Systems" }).click();
  await expect(page).toHaveURL(/\/systems\/$/);
  await page.locator(".ds-list-item", { hasText: "Gavin Newsom" }).first().click();
  await expect(page).toHaveURL(/\/systems\/\?s=gavin-newsom$/);
  await expect(page.locator("h1")).toHaveText("Gavin Newsom");
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same === true)).toBe(true);
  // The test is on this host (docs/adr/0007). With accounts built, so are the terms; without, the privacy page is rodmjay.com's.
  await expect(page.locator(".rvpn-links a", { hasText: "Take the test" })).toHaveAttribute("href", "/test/");
  await expect(page.locator(".rvpn-foot p:last-of-type a")).toHaveAttribute("href", ACCOUNTS ? "/terms/" : "https://rodmjay.com/privacy/");
  expect(await page.locator('a[href^="/rvp"], a[href^="/es/rvp"]').count()).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("rvp site: Spanish keeps the same page, and a missing page is a 404 in the product's look", async ({ page }) => {
  await go(page, "/systems/?s=gavin-newsom");
  // The feed (Rod 12/9): a visible footer link and the page's own <link rel="alternate"> in each language.
  await expect(page.locator(".rvpn-foot a", { hasText: "RSS feed" })).toHaveAttribute("href", "/feed.xml");
  await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute("href", "https://rvp.squared.pro/feed.xml");
  await page.locator(".rvpn-bar select").selectOption("es");
  await expect(page).toHaveURL(/\/es\/systems\/\?s=gavin-newsom$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es-419");
  await expect(page.locator(".rvpn-foot a", { hasText: "Canal RSS" })).toHaveAttribute("href", "/es/feed.xml");
  await expect(page.locator(".rvpn-foot p:last-of-type a")).toHaveAttribute("href", ACCOUNTS ? "/es/terms/" : "https://rodmjay.com/privacy/es/");
  const res = await go(page, "/rvp/");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1").first()).toHaveText("Page not found");
  await expect(page.locator('a[href="/"]')).toBeVisible();
  for (const b of await page.locator("a.ds-btn").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `404 ${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test("rvp site: no accessibility violations on the home, the index, a profile and Spanish", async ({ page }) => {
  for (const path of ["/", "/systems/", "/systems/?s=gavin-newsom", "/es/"]) {
    await go(page, path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
});

// docs/adr/0006: the pages are only a frame; what they show is the feed. So a system added to the database has its page
// with no new build, an address from before forwards to it, and a feed that can't be reached says so and can be retried.
test("rvp site: a system that is only in the feed has its page; an old address forwards; a failed feed can be retried", async ({ page }) => {
  const feed = fixture(), source = feed.db.sources[0];
  feed.db.systems.push({ id: "new00001", name: "Jane Example", kind: "person", qid: null });
  source.roles.push({ s: "new00001", r: "context" });
  await page.unrouteAll();
  await serveFeed(page, feed);
  await go(page, "/systems/?s=jane-example");
  await expect(page.locator("h1")).toHaveText("Jane Example");
  await expect(page).toHaveTitle("Jane Example · RVP System");
  await page.locator(".rvpn-back").click();
  await page.locator("#systems-q").fill("Jane Example"); // the list shows 24 at a time (Batch 31)
  await expect(page.locator(".ds-list-item", { hasText: "Jane Example" }).first()).toBeVisible();
  await expect(page).toHaveTitle("Systems · RVP System");
  // A name that isn't in the feed: the 404's words, in the page's frame.
  await go(page, "/es/systems/?s=nadie");
  await expect(page.locator("h1")).toHaveText("Página no encontrada");
  // Before 12/5 each system had its own built page at /systems/<name>/.
  // It forwards in the same language and keeps its #anchor.
  await page.goto("/es/systems/tucker-carlson/#stories");
  await expect(page).toHaveURL(/\/es\/systems\/\?s=tucker-carlson#stories$/);
  await expect(page.locator("h1")).toHaveText("Tucker Carlson");
  // Moving from one system to another starts at the top.
  await page.locator("#connections").scrollIntoViewIfNeeded();
  await page.locator("main").getByRole("link", { name: "Fox News" }).first().click();
  await expect(page.locator("h1")).toHaveText("Fox News");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // The feed is down, then back.
  await page.unrouteAll();
  await serveFeed(page, 503);
  await go(page, "/es/");
  // The fixed text stays (design/specs/rvp-news.md "Live data states"); the sentence is announced.
  await expect(page.locator("h1")).toHaveText("Noticias");
  await expect(page.locator(".rvpn-page > p").first()).toHaveText("Cada noticia, de quién trata y lo que mostró.");
  await expect(page.locator("main [role=alert]")).toHaveText("No se pudieron cargar las noticias.");
  const retry = page.getByRole("button", { name: "Intentar de nuevo" });
  expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await page.unrouteAll();
  await serveFeed(page);
  await retry.click();
  await expect(page.locator(".rvpn-story")).toHaveCount(9);
});

test("rvp site: under 600px the header's links sit on one row, the test link reads Test and keeps its full name", async ({ page }) => {
  for (const width of [320, 375]) for (const [path, short, full] of [["/", "Test", "Take the test"], ["/es/", "Prueba", "Hacer la prueba"]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await go(page, path);
    const tops = await page.locator(".rvpn-links a").evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)));
    expect(new Set(tops).size, `${path} at ${width}`).toBe(1);
    const link = page.locator(".rvpn-links").getByRole("link", { name: full });
    await expect(link).toBeVisible();
    await expect(link.locator(".rvpn-short")).toHaveText(short);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${path} at ${width}`).toBe(true);
  }
});

test("rvp site: a headline opens its story page, with its sources in new tabs and a link back to the news", async ({ page }) => {
  await go(page, "/");
  const first = page.locator(".rvpn-story h3 a").first(), title = await first.textContent();
  await first.click();
  await expect(page).toHaveURL(/\/story\/\?id=/);
  await expect(page.locator("h1")).toHaveText(title!);
  const out = page.locator("#src-1 a[href^='https://']").first();
  await expect(out).toHaveAttribute("target", "_blank");
  await expect(out).toHaveAttribute("rel", "noopener noreferrer");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.locator(".rvpn-back").click();
  await expect(page).toHaveURL(/\/$/);
});
