import { existsSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { RVP_ACCOUNT_API } from "../src/lib/rvp-feed.mjs";
import { fixture, go, serveFeed } from "./rvp-feed";

// The test's accounts on rvp.squared.pro (docs/adr/0007): nothing is sent until the person asks for a code; the result goes
// with the code as scores, never answers; the account page lists results and deletes everything; signed-in stories are ordered,
// never hidden. The account function is answered here, so no test calls Supabase. Only in an RVP site build with RVP_ACCOUNTS=1.
test.skip(!existsSync("out/account/index.html"), "accounts aren't built here (RVP_ACCOUNTS off)");

const bank = JSON.parse(readFileSync("src/rvp/bank.json", "utf8"));
const target: Record<string, string> = { R: "R.Intellectual", V: "V.Pragmatic", P: "P.Creative" };
const strategist = `v=${encodeURIComponent(bank.version)}&a=${bank.questions.map((q: { dimension: string; options: { facet: string }[] }) => q.options.findIndex((o) => o.facet === target[q.dimension])).join("")}`;
const SESSION = { access_token: "a".repeat(60), refresh_token: "r".repeat(40), expires_at: Math.floor(Date.now() / 1000) + 3600 };
const scores = { "R.Physical": 10, "R.Intellectual": 90, "R.Social": 20, "V.Moral": 30, "V.Aesthetic": 10, "V.Pragmatic": 80, "P.Creative": 85, "P.Adaptive": 40, "P.Sustaining": 5 };
const ME = { ok: true, profile: { email: "sam@example.test", lang: "en", created_at: "2026-12-05T00:00:00Z" },
  results: [{ id: "r1", taken_at: "2026-12-05T00:00:00Z", bank_version: bank.version, code: "R.Intellectual-V.Pragmatic-P.Creative", secondary: null, scores }] };

/** Answers the account function and records what the page sent. */
async function account(page: Page, replies: Record<string, unknown> = {}) {
  const sent: Record<string, unknown>[] = [];
  await page.route(RVP_ACCOUNT_API, async (r) => {
    const h = { "access-control-allow-origin": "*" };
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...h, "access-control-allow-headers": "content-type, authorization" } });
    const b = r.request().postDataJSON();
    sent.push(b);
    const reply = replies[b.action] ?? (b.action === "verify" ? { ok: true, saved: true, session: SESSION } : b.action === "me" ? ME : { ok: true });
    return r.fulfill({ json: reply, headers: h });
  });
  return sent;
}
const signIn = (page: Page) => page.addInitScript((s) => { try { sessionStorage.setItem("rvp:session", JSON.stringify(s)); } catch {} }, SESSION);

test("rvp account: the result page sends nothing until a code is asked for, and then sends scores, never answers", async ({ page }) => {
  const sent = await account(page);
  await page.goto(`/test/result/#${strategist}`);
  await expect(page.locator(".acct-save h2")).toHaveText("Keep this result");
  // The honeypot is in the form for bots but off screen for people (Designer 12/6).
  const hp = await page.locator("#acct-website").boundingBox();
  expect(hp === null || hp.x + hp.width < 0).toBe(true);
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  await page.waitForTimeout(3000); // the form drops sends under 3 seconds (bots)
  await page.getByLabel("Email").fill("sam@example.test");
  // Accounts are 18+ (Rod 12/5): without the box, nothing is sent.
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByText("Confirm you're 18 or older to make an account.")).toBeVisible();
  expect(sent).toEqual([]);
  await page.getByLabel("I'm 18 or older.").check();
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByLabel("8-digit code")).toBeVisible();
  expect(sent.map((x) => x.action)).toEqual(["start"]);
  expect(Object.keys(sent[0]).sort()).toEqual(["action", "email", "hp", "lang", "t"]);
  await page.getByLabel("8-digit code").fill("12345678");
  await expect(page.locator(".acct-save h2")).toContainText("Result saved");
  const v = sent.find((x) => x.action === "verify") as { result: { scores: Record<string, number>; code: string } };
  expect(Object.keys(v.result).sort()).toEqual(["bank_version", "code", "scores", "secondary"]);
  expect(Object.keys(v.result.scores)).toHaveLength(9);
  expect(v.result.code).toBe("R.Intellectual-V.Pragmatic-P.Creative");
  expect(JSON.stringify(sent)).not.toContain(strategist.split("&a=")[1]);
});

test("rvp account: the account page lists results, needs the typed word, and deletes everything", async ({ page }) => {
  await signIn(page);
  const sent = await account(page);
  await go(page, "/account/");
  await expect(page.locator("h1")).toHaveText("Your account");
  await expect(page.getByRole("link", { name: "The Strategist" })).toBeVisible();
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByText("Type DELETE in capital letters.")).toBeVisible();
  expect(sent.some((x) => x.action === "delete")).toBe(false);
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.locator("h1")).toHaveText("Your account is deleted");
  expect(sent.find((x) => x.action === "delete")).toMatchObject({ confirm: "DELETE" });
  expect(await page.evaluate(() => sessionStorage.getItem("rvp:session"))).toBeNull();
});

test("rvp account: an old sign-in asks for a fresh code before deleting", async ({ page }) => {
  await signIn(page);
  let n = 0;
  const sent = await account(page, { get delete() { return n++ === 0 ? { ok: false, error: "fresh" } : { ok: true }; } });
  await go(page, "/account/");
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByText("To confirm it's you, we'll send a new code first.")).toBeVisible();
  // The step asks for the code itself (Security 12/6): a login request for the signed-in email, before any code is typed.
  await expect.poll(() => sent.filter((x) => x.action === "login").length).toBe(1);
  expect(sent.find((x) => x.action === "login")).toMatchObject({ email: "sam@example.test" });
  await page.getByLabel("8-digit code").fill("12345678");
  await expect(page.locator("h1")).toHaveText("Your account is deleted");
});

test("rvp account: signed in, stories that match come first; every story stays; newest first is one tap", async ({ page }) => {
  const feed = fixture();
  // The Country section is the first one shown with no place chosen; the match is the story newest-first puts last in it.
  await serveFeed(page, feed);
  await go(page, "/");
  await expect(page.locator('[aria-labelledby="sec-country"] h3 a').first()).toBeVisible();
  // A headline opens its story page (Batch 29); with no stories in the feed a story's id is its one article's id.
  const ids = await page.locator('[aria-labelledby="sec-country"] h3 a').evaluateAll((a) => a.map((x) => new URL((x as HTMLAnchorElement).href).searchParams.get("id")));
  const first = feed.db.sources.find((s) => s.id === ids[ids.length - 1])!.id;
  for (const s of feed.db.sources) s.terms = s.id === first ? ["housing"] : [];
  feed.facets = [{ facet: "V.Pragmatic", term: "housing", weight: 1 }];
  await page.unrouteAll();
  await serveFeed(page, feed);
  await signIn(page);
  await account(page);
  await go(page, "/");
  const n = await page.locator(".rvpn-story").count();
  await expect(page.locator(".rvpn-order")).toContainText("come first");
  const top = await page.locator(".rvpn-story h3 a").first().getAttribute("href");
  expect(top).toBe(`/story/?id=${first}`);
  await page.getByRole("button", { name: "Show newest first" }).click();
  expect(await page.locator(".rvpn-story h3 a").first().getAttribute("href")).not.toBe(top);
  expect(await page.locator(".rvpn-story").count()).toBe(n);
});

test("rvp account: terms name no person and say what the test is, what's kept and what it's for", async ({ page }) => {
  for (const [path, lines] of [["/terms/", ["Pro Squared Holdings LLC", "18 or older", "privacy@squared.pro", "hasn't been validated and isn't a scientific instrument", "Nothing is saved unless you make an account", "order the stories", "delete your account"]],
    ["/es/terms/", ["Pro Squared Holdings LLC", "18 años o más", "privacy@squared.pro", "No está validado ni es un instrumento científico", "No se guarda nada si no crea una cuenta", "ordenar las noticias", "eliminar su cuenta"]]] as const) {
    await page.goto(path);
    const text = await page.locator("main").innerText();
    for (const l of lines) expect(text, path).toContain(l);
    expect(text, path).not.toMatch(/\bRod\b|Johnson|rodmjay/i);
    expect((await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations, path).toEqual([]);
  }
  await page.goto("/");
  await expect(page.locator(".rvpn-foot a")).toHaveAttribute("href", "/terms/");
});

test("rvp account: the account page passes axe signed out and signed in", async ({ page }) => {
  await account(page);
  await go(page, "/account/");
  expect((await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations).toEqual([]);
  await signIn(page);
  await go(page, "/account/");
  await expect(page.locator("h1")).toHaveText("Your account");
  expect((await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations).toEqual([]);
});
