import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

// RVP System's news pages (src/rvp/news, design/specs/rvp-news.md): the news home, the systems index and a page per
// system, in their own shell. Skipped where they aren't built (RVP_NEWS_ON off: production before Rod's yes).
test.skip(!existsSync("out/rvp/systems/index.html"), "the RVP System news pages aren't built here (RVP_NEWS_ON off)");

test("rvp news: home to a system and back without a reload; the header never re-mounts", async ({ page }) => {
  await page.goto("/rvp/");
  await expect(page.locator("h1")).toHaveText("News");
  await expect(page.locator(".rvpn-story")).toHaveCount(8);
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; (document.querySelector(".rvpn-bar") as HTMLElement).dataset.kept = "1"; });
  await page.locator(".rvpn-links a", { hasText: "Systems" }).click();
  await expect(page).toHaveURL(/\/rvp\/systems\/$/);
  await expect(page.locator(".rvpn-links a[aria-current=page]")).toHaveText("Systems");
  await page.locator(".ds-list-item", { hasText: "Gavin Newsom" }).click();
  await expect(page.locator("h1")).toHaveText("Gavin Newsom");
  // Said and shown are two labeled lists, and the comparison reads as words: no number, grade or score.
  await expect(page.getByRole("list", { name: "Said", exact: true }).locator("li")).toHaveCount(7);
  await expect(page.getByRole("list", { name: "Shown by actions" }).locator("li")).toHaveCount(6);
  await expect(page.locator(".ds-banner")).toHaveText(/Not enough evidence yet\. No stated choice has been tested by an action\./);
  await expect(page.locator("main")).not.toContainText(/hypocri|undefined|0\.\d/i);
  await page.locator(".rvpn-links a", { hasText: "News" }).click();
  await expect(page).toHaveURL(/\/rvp\/$/);
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same === true && (document.querySelector(".rvpn-bar") as HTMLElement).dataset.kept === "1")).toBe(true);
});

test("rvp news: a thin system shows only what it has, in Spanish too, with no sideways scroll at 320", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [path, title] of [["/rvp/systems/valero-energy/", "Resources"], ["/es/rvp/systems/valero-energy/", "Recursos"]]) {
    await page.goto(path);
    await expect(page.locator("main h2").first()).toHaveText(title);
    await expect(page.locator("main h2")).toHaveCount(2);
    for (const s of await page.locator("main section").all()) expect(await s.locator("li, blockquote").count()).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await expect(page.locator("html")).toHaveAttribute("lang", "es-419");
});

// Designer 12/3: a link's padded target must never cover the visible text of a neighbouring link (tapping "Texas"
// opened the source under it). Every point of a link's own text has to hit that link.
test("rvp news: no link's target covers another link's text", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/es/rvp/systems/gavin-newsom/", "/es/rvp/", "/rvp/systems/gavin-newsom/"]) {
    await page.goto(path);
    const stolen = await page.evaluate(() => {
      const lost: string[] = [];
      for (const a of document.querySelectorAll<HTMLAnchorElement>("main a")) {
        const pad = parseFloat(getComputedStyle(a).paddingTop) || 0;
        a.scrollIntoView({ block: "center" });
        for (const r of a.getClientRects()) {
          if (r.width < 2) continue;
          // The top and bottom edge of this line's own text, inside the padding.
          for (const y of [r.top + pad + 1, r.bottom - pad - 1]) {
            const hit = document.elementFromPoint(r.left + r.width / 2, y)?.closest("a");
            if (hit !== a) lost.push(`${a.textContent?.trim().slice(0, 30)} -> ${hit?.textContent?.trim().slice(0, 30)}`);
          }
        }
      }
      return [...new Set(lost)];
    });
    expect(stolen, path).toEqual([]);
  }
});

test("rvp news: the test's other old addresses still redirect", async ({ request }) => {
  for (const [from, to] of [["/rvp/take/", "/personality-test/take/"], ["/es/rvp/result/", "/es/personality-test/result/"], ["/rvp/healer/", "/personality-test/healer/"]]) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status()).toBe(301);
    expect(r.headers().location).toBe(to);
  }
});
