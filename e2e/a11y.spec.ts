import AxeBuilder from "@axe-core/playwright";
import { existsSync } from "node:fs";
import { serveFeed } from "./rvp-feed";
import { expect, test } from "@playwright/test";

// Accessibility (WCAG 2.1 AA, EN and ES, at 1280 and 375) on every kind of page, the same approach as Privacy Squared's
// spec. axe checks what a machine can (contrast, names, roles, landmarks, labels); the rest (screen reader wording,
// zoom, reduced motion) is Designer's staging check. Add a path here when a new kind of page ships.
const PAGES = {
  en: ["/", "/blog/", "/blog/ai-writes-the-code/", "/blog/tag/architecture/", "/privacy/", "/quotes/", "/remove/", "/recipes/", "/recipes/all/", "/recipes/about/", "/recipes/gallo-pinto/", "/recipes/tag/course-main/", "/recipes/easy-oven-fried-chicken/", "/recipes/all/?tags=season:summer&q=chicken", "/404.html"],
  es: ["/es/", "/es/blog/", "/es/blog/ia-escribe-el-codigo/", "/es/blog/tag/arquitectura/", "/privacy/es/", "/es/quotes/", "/es/remove/", "/es/recipes/", "/es/recipes/all/", "/es/recipes/about/", "/es/recipes/gallo-pinto/", "/es/recipes/tag/season-winter/"],
};
// Discover SLC is built only where DISCOVER_ON=1 (staging, checks, and production once DISCOVER_LIVE=1): test it where it
// exists, so a build with it off doesn't test the 404 page under its URL.
if (existsSync("out/slc/index.html")) { PAGES.en.push("/slc/", "/slc/?when=weekend", "/slc/events/"); PAGES.es.push("/es/slc/", "/es/slc/events/"); }
// RVP System's news pages the same way (RVP_NEWS_ON): the home, the index, the full profile and a thin one.
if (existsSync("out/rvp/systems/index.html")) for (const [l, b] of [["en", "/rvp/"], ["es", "/es/rvp/"]] as const) PAGES[l].push(b, `${b}systems/`, `${b}systems/?s=gavin-newsom`, `${b}systems/?s=valero-energy`, `${b}systems/?s=democratic-party`);
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

for (const lang of ["en", "es"] as const) {
  for (const path of PAGES[lang]) {
    test(`a11y ${lang} ${path}`, async ({ page }) => {
      await page.addInitScript((l) => { try { localStorage.setItem("ds-lang", l); } catch {} }, lang);
      const news = path.includes("/rvp/"); // RVP System's pages show their data once the feed has answered (e2e/rvp-feed.ts)
      if (news) await serveFeed(page);
      await page.goto(path);
      if (news) await page.locator("main:not([aria-busy])").waitFor();
      await page.waitForLoadState("networkidle");
      // Let entrance fades finish, or axe measures contrast mid-fade. Endless animations are skipped.
      await page.evaluate(() => Promise.all(document.getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => undefined))));
      if (path !== "/404.html") await expect(page.locator("html")).toHaveAttribute("lang", new RegExp(`^${lang}`));
      // `as never`: axe pins a newer playwright-core than the test runner; the page is the same object at runtime.
      const { violations } = await new AxeBuilder({ page: page as never }).withTags(TAGS).analyze();
      const lines = violations.map(
        (v) => `${v.id} (${v.impact}) ${v.nodes.length}x: ${v.help}\n   ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`,
      );
      expect(lines, lines.join("\n")).toEqual([]);
    });
  }
}
