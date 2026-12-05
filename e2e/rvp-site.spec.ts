import { existsSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The RVP site build (npm run build:rvp-site; docs/adr/0005): the news pages alone at the root of rvp.squared.pro.
// Skipped against the personal site's build, whose own specs are skipped here in turn by what they look for.
test.skip(!existsSync("out/systems/index.html") || existsSync("out/blog"), "not the RVP site build (RVP_SITE off)");

test("rvp site: the news is the home, pages name this host, and nothing points back into the personal site's paths", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.headers()["x-robots-tag"]).toBe("noindex");
  expect(res?.headers()["content-security-policy"]).toMatch(/script-src 'self';.*connect-src 'self';/);
  await expect(page.locator("h1")).toHaveText("News");
  await expect(page.locator(".rvpn-story")).toHaveCount(43);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://rvp.squared.pro/");
  await expect(page.locator('link[rel="alternate"][hreflang="es-419"]')).toHaveAttribute("href", "https://rvp.squared.pro/es/");
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  await page.locator(".rvpn-links a", { hasText: "Systems" }).click();
  await expect(page).toHaveURL(/\/systems\/$/);
  await page.locator(".ds-list-item", { hasText: "Gavin Newsom" }).click();
  await expect(page).toHaveURL(/\/systems\/gavin-newsom\/$/);
  await expect(page.locator("h1")).toHaveText("Gavin Newsom");
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same === true)).toBe(true);
  // The test and the privacy page live on rodmjay.com; every other link stays on this host and off /rvp/.
  await expect(page.locator(".rvpn-links a", { hasText: "Take the test" })).toHaveAttribute("href", "https://rodmjay.com/personality-test/");
  await expect(page.locator(".rvpn-foot a")).toHaveAttribute("href", "https://rodmjay.com/privacy/");
  expect(await page.locator('a[href^="/rvp"], a[href^="/es/rvp"]').count()).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("rvp site: Spanish keeps the same page, and a missing page is a 404 in the product's look", async ({ page }) => {
  await page.goto("/systems/gavin-newsom/");
  await page.locator(".rvpn-bar select").selectOption("es");
  await expect(page).toHaveURL(/\/es\/systems\/gavin-newsom\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es-419");
  await expect(page.locator(".rvpn-foot a")).toHaveAttribute("href", "https://rodmjay.com/privacy/es/");
  const res = await page.goto("/rvp/");
  expect(res?.status()).toBe(404);
  await expect(page.locator("h1").first()).toHaveText("Page not found");
  await expect(page.locator('a[href="/"]')).toBeVisible();
  for (const b of await page.locator("a.ds-btn").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `404 ${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test("rvp site: no accessibility violations on the home, the index, a profile and Spanish", async ({ page }) => {
  for (const path of ["/", "/systems/", "/systems/gavin-newsom/", "/es/"]) {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.length}`)).toEqual([]);
  }
});
