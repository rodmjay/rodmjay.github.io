import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { go, serveFeed } from "./rvp-feed";

// RVP System's news pages (src/rvp/news, design/specs/rvp-news.md): the news home, the systems index and a page per
// system, in their own shell, on rvp.squared.pro (the RVP site build; docs/adr/0005, 0007).
test.skip(!existsSync("out/systems/index.html") || existsSync("out/blog"), "not the RVP site build (RVP_SITE off)");
test.beforeEach(({ page }) => serveFeed(page));

test("rvp news: home to a system and back without a reload; the header never re-mounts", async ({ page }) => {
  await go(page, "/");
  await expect(page.locator("h1")).toHaveText("News");
  await expect(page.locator(".rvpn-story")).toHaveCount(9);
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; (document.querySelector(".rvpn-bar") as HTMLElement).dataset.kept = "1"; });
  await page.locator(".rvpn-links a", { hasText: "Systems" }).click();
  await expect(page).toHaveURL(/\/systems\/$/);
  await expect(page.locator(".rvpn-links a[aria-current=page]")).toHaveText("Systems");
  await page.locator(".ds-list-item", { hasText: "Gavin Newsom" }).first().click();
  await expect(page.locator("h1")).toHaveText("Gavin Newsom");
  // Said and shown are two labeled lists, and the comparison reads as words: no number, grade or score.
  await expect(page.getByRole("list", { name: "Said", exact: true }).locator("li")).toHaveCount(7);
  await expect(page.getByRole("list", { name: "Shown by actions" }).locator("li")).toHaveCount(6);
  await expect(page.locator(".ds-banner")).toHaveText(/Not enough evidence yet\. No stated choice has been tested by an action\./);
  await expect(page.locator("main")).not.toContainText(/hypocri|undefined|0\.\d/i);
  await page.locator(".rvpn-links a", { hasText: "News" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same === true && (document.querySelector(".rvpn-bar") as HTMLElement).dataset.kept === "1")).toBe(true);
});

test("rvp news: a thin system shows only what it has, in Spanish too, with no sideways scroll at 320", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [path, title] of [["/systems/?s=valero-energy", "Connections"], ["/es/systems/?s=valero-energy", "Conexiones"]]) {
    await go(page, path);
    await expect(page.locator("main h2").first()).toHaveText(title);
    await expect(page.locator("main h2")).toHaveCount(3); // Batch 32 order: Connections (it only shares stories), Stories and sources, Resources
    for (const s of await page.locator("main section").all()) expect(await s.locator("li, blockquote").count()).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await expect(page.locator("html")).toHaveAttribute("lang", "es-419");
});

// Designer 12/3: a link's padded target must never cover the visible text of a neighbouring link (tapping "Texas"
// opened the source under it). Every point of a link's own text has to hit that link.
test("rvp news: no link's target covers another link's text", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/es/systems/?s=gavin-newsom", "/es/", "/systems/?s=gavin-newsom"]) {
    await go(page, path);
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

// The web of systems (design/specs/rvp-news.md "Connections, the web"): a node is a link, so a click walks the web from
// page to page with no reload. The home draws none and names no system (DECISIONS 12/5).
test("rvp news: the web walks from node to node without a reload", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await go(page, "/");
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  await expect(page.locator(".rvpn-web")).toHaveCount(0);
  await page.locator(".rvpn-links a", { hasText: "Systems" }).click();
  await expect(page.locator("#belong")).toHaveText("Who belongs where");
  await expect(page.locator(".rvpn-belong")).toContainText("Democratic Party");
  await page.locator("#systems-q").fill("California State Legislature"); // the list shows 24 at a time (Batch 31)
  await page.locator(".ds-list-item", { hasText: "California State Legislature" }).first().click();
  await expect(page.locator("h1")).toHaveText("California State Legislature");
  // Its own small web: the page's system in the middle (not a link to itself), its ties around it, and the same ties in words.
  const web = page.locator("#connections").locator("xpath=ancestor::section").locator(".rvpn-web.mid");
  await expect(web.getByRole("img", { name: "California State Legislature, Organization" })).toBeVisible();
  await expect(page.locator("main")).toContainText("Catherine Blakespear is a member of the California State Legislature.");
  await web.getByRole("link", { name: "Catherine Blakespear, Person" }).click();
  await expect(page.locator("h1")).toHaveText("Catherine Blakespear");
  await expect(page.getByRole("list", { name: "In the same stories" }).locator("li").first()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
  // A phone web that can't hold every tie says how many more are in the list under it.
  const left = 15;
  await page.setViewportSize({ width: 375, height: 812 });
  await go(page, "/es/systems/?s=gavin-newsom");
  await expect(page.locator(".rvpn-web.phone")).toContainText(`${left} más en la lista`);
});

test("rvp news: every name fits its node, renders at 12px or more, and nothing scrolls sideways", async ({ page }) => {
  for (const [width, kind] of [[320, "phone"], [375, "phone"], [600, "mid"], [840, "mid"], [1280, "mid"]] as const) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/es/"]) {
      await go(page, path);
      await expect(page.locator(".rvpn-web"), path).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${path} at ${width}`).toBe(true);
    }
    for (const path of ["/systems/?s=gavin-newsom", "/es/systems/?s=california-state-legislature"]) {
      await go(page, path);
      await page.evaluate(() => document.fonts.ready);
      const report = await page.evaluate((k) => {
        const svg = document.querySelector<SVGSVGElement>(`.rvpn-web.${k} svg`)!, out: string[] = [];
        const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        if (14 * scale < 12) out.push(`names render at ${(14 * scale).toFixed(1)}px`);
        for (const node of svg.querySelectorAll(".rvpn-node")) {
          const box = node.querySelector("rect")!.getBBox();
          for (const line of node.querySelectorAll("text > tspan")) if ((line as SVGTSpanElement).getComputedTextLength() > box.width - 8) out.push(`"${line.textContent}" is too wide for its node`);
          const text = node.querySelector("text")!.getBBox();
          if (text.y < box.y || text.y + text.height > box.y + box.height) out.push(`"${node.textContent}" is too tall for its node`);
        }
        if (document.documentElement.scrollWidth > window.innerWidth) out.push("sideways scroll");
        const visible = [...document.querySelectorAll(".rvpn-web")].filter((w) => getComputedStyle(w).display !== "none").length;
        if (visible !== 1) out.push(`${visible} drawings showing`);
        for (const node of svg.querySelectorAll("a.rvpn-node")) if (node.getBoundingClientRect().height < 48) out.push(`"${node.getAttribute("aria-label")}" is under 48px tall`);
        return out;
      }, kind);
      expect(report, `${path} at ${width}`).toEqual([]);
    }
  }
});

// Who belongs where (Designer 12/4): in a card the party label sits above its members, and no name runs past the card.
test("rvp news: in the belong cards no link passes its card, and a party label is a 48px link", async ({ page }) => {
  for (const width of [375, 840, 1280]) for (const path of ["/systems/", "/es/systems/"]) {
    await page.setViewportSize({ width, height: 900 });
    await go(page, path);
    await page.evaluate(() => document.fonts.ready);
    const out = await page.evaluate(() => {
      const bad: string[] = [];
      for (const card of document.querySelectorAll<HTMLElement>(".rvpn-belong > .ds-card")) {
        const box = card.getBoundingClientRect(), cs = getComputedStyle(card), left = box.left + parseFloat(cs.paddingLeft), right = box.right - parseFloat(cs.paddingRight);
        for (const a of card.querySelectorAll("a")) for (const r of a.getClientRects()) if (r.left < left - 0.5 || r.right > right + 0.5) bad.push(`"${a.textContent}" passes its card`);
        for (const a of card.querySelectorAll("dt a, h3 a")) if (a.getBoundingClientRect().height < 48) bad.push(`"${a.textContent}" is under 48px tall`);
      }
      return bad;
    });
    expect(out, `${path} at ${width}`).toEqual([]);
  }
});

// Former ties (design/specs/rvp-news.md "Former ties"; the 12/5 batch has the first): a past sentence on both systems'
// pages, no node or line for it, and a last "Former members" row on the body's card.
test("rvp news: a former tie reads in the past on both pages and is not drawn", async ({ page }) => {
  await go(page, "/systems/?s=charlie-kirk");
  await expect(page.locator(".rvpn-web")).toHaveCount(0); // only ended ties: the list, no drawing
  await expect(page.locator("main")).toContainText("Charlie Kirk was a member of Turning Point USA until September 10, 2025.");
  await expect(page.locator("main")).toContainText("Charlie Kirk backed Donald Trump until September 10, 2025.");
  await go(page, "/es/systems/?s=turning-point-usa");
  await expect(page.locator("main")).toContainText("Charlie Kirk fue integrante de Turning Point USA hasta el 10 de septiembre de 2025.");
  await expect(page.locator(".rvpn-web a.rvpn-node").first()).toBeAttached();
  await expect(page.locator('.rvpn-web [aria-label^="Charlie Kirk"]')).toHaveCount(0);
  for (const [path, label, line] of [["/systems/", "Former members", "Tucker Carlson, until April 24, 2023"], ["/es/systems/", "Exintegrantes", "Tucker Carlson, hasta el 24 de abril de 2023"]]) {
    await go(page, path);
    const row = page.locator(".rvpn-belong > .ds-card", { hasText: "Fox News" }).locator("dl > div").last();
    await expect(row.locator("dt")).toHaveText(label);
    expect((await row.locator("dt").boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await expect(row.locator("dd")).toHaveText([line]);
  }
});

// Local, State, Country (design/specs/rvp-news.md): the visitor's place is saved only in this browser.
test("rvp news: a chosen place makes Local and State sections, is remembered, and nothing is hidden", async ({ page }) => {
  await go(page, "/");
  await expect(page.getByRole("heading", { name: "Local", exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Change location" }).click();
  await page.locator("#place-state").selectOption("US-CA");
  await page.locator("#place-city").selectOption("Los Angeles");
  await expect(page.getByRole("heading", { level: 2, name: "Local" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "State" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 2, name: "Local" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("rvp-place"))).toContain("US-CA");
  await page.getByRole("button", { name: "Change location" }).click();
  await page.locator("#place-state").selectOption("");
  await expect(page.getByRole("heading", { level: 2, name: "Local" })).toHaveCount(0);
});

test("rvp news: no home column is empty with no place picked, and who belongs where opens ten bodies at a time", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".rvpn-col").first().locator("h2").first()).toBeVisible();
  expect(await page.locator(".rvpn-col:empty").count()).toBeLessThan(2);
  await expect(page.locator(".rvpn-col").first()).not.toBeEmpty();
  await page.goto("/systems/");
  await expect(page.locator(".rvpn-belong > .ds-card").first()).toBeVisible();
  expect(await page.locator(".rvpn-belong > .ds-card").count()).toBeLessThanOrEqual(10);
});
