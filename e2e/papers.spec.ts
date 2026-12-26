import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// White papers (Rod 12/23): the index links the paper; the paper page needs name and email, then shows the signed link
// at once. The PDF never sits in out/ (it comes from a private bucket).
const API = "https://ibrovaaqbddkhqsmadqk.supabase.co/functions/v1/whitepaper-request";
const SLUG = "software-delivery-control-system";

for (const [lang, base] of [["en", "/white-papers/"], ["es", "/es/white-papers/"]] as const) {
  test(`white papers ${lang}: index → paper, no axe violations, no sideways scroll`, async ({ page }) => {
    await page.addInitScript((l) => { try { localStorage.setItem("ds-lang", l); } catch {} }, lang);
    await page.goto(base);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.locator(`.paper-toc a[href="${base}${SLUG}/"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`${base}${SLUG}/$`));
    await expect(page.locator(".paper-contents li")).toHaveCount(13);
    await expect(page.locator(".paper-figure img")).toHaveAttribute("alt", /.+/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth));
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });
}

test("white paper form: name and email required, then the link shows at once", async ({ page }) => {
  let sent: any = null;
  await page.route(API, (route) => { sent = route.request().postDataJSON(); return route.fulfill({ json: { ok: true, url: "https://example.test/paper.pdf" } }); });
  await page.goto(`/white-papers/${SLUG}/`);
  test.skip((await page.locator("#rf-name").count()) === 0, "form is off (PAPERS_LIVE)");
  await page.locator("#rf-submit").click();
  await expect(page.locator("#rf-name-err")).toBeVisible();
  expect(sent).toBeNull();
  await page.fill("#rf-name", "Ana Prueba");
  await page.fill("#rf-email", "ana@example.test");
  await page.locator("#rf-submit").click();
  await expect(page.locator("#rdone-link")).toHaveAttribute("href", "https://example.test/paper.pdf");
  expect(Object.keys(sent).sort()).toEqual(["company", "consent", "email", "hp", "lang", "name", "paper", "role", "t"]);
  expect(sent).toMatchObject({ paper: SLUG, name: "Ana Prueba", email: "ana@example.test", company: null, role: null, consent: false, hp: "", lang: "en" });
});

test("white paper form shows the rate limit message", async ({ page }) => {
  await page.route(API, (route) => route.fulfill({ json: { ok: false, error: "rate_limited", retry_minutes: 12 } }));
  await page.goto(`/white-papers/${SLUG}/`);
  test.skip((await page.locator("#rf-name").count()) === 0, "form is off (PAPERS_LIVE)");
  await page.fill("#rf-name", "Ana");
  await page.fill("#rf-email", "ana@example.test");
  await page.locator("#rf-submit").click();
  await expect(page.locator("#rf-banner")).toContainText("12 minutes");
});
