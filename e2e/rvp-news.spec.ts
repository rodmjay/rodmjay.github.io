import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

// RVP System's news pages (src/rvp/news, design/specs/rvp-news.md): the news home, the systems index and a page per
// system, in their own shell. Skipped where they aren't built (RVP_NEWS_ON off: production before Rod's yes).
test.skip(!existsSync("out/rvp/systems/index.html"), "the RVP System news pages aren't built here (RVP_NEWS_ON off)");

test("rvp news: home to a system and back without a reload; the header never re-mounts", async ({ page }) => {
  await page.goto("/rvp/");
  await expect(page.locator("h1")).toHaveText("News");
  // db.next.json (staging and checks, RVP_NEWS_STAGED) holds the next batch; db.json is what is public.
  await expect(page.locator(".rvpn-story")).toHaveCount(existsSync("out/rvp/systems/robert-rivas/index.html") ? 43 : 14);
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
    await expect(page.locator("main h2")).toHaveCount(3); // Resources, Connections (it only shares stories), Stories and sources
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

// The web of systems (design/specs/rvp-news.md "Connections, the web"): a node is a link, so a click walks the web from
// page to page with no reload. The whole web shows from 840px; below that the most connected system's small web.
test("rvp news: the web walks from node to node without a reload", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/rvp/");
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  const wholeWeb = page.locator(".rvpn-web.whole");
  await expect(wholeWeb).toBeVisible();
  await expect(page.locator(".rvpn-web.phone, .rvpn-web.mid")).toHaveCount(2);
  for (const w of await page.locator(".rvpn-web.phone, .rvpn-web.mid").all()) await expect(w).toBeHidden();
  // The whole web draws recorded relations only; who belongs to what is read on the index (Designer 12/4).
  await expect(wholeWeb.getByRole("link", { name: "Democratic Party, Party" })).toHaveCount(0);
  await page.locator(".rvpn-see").click();
  await expect(page).toHaveURL(/\/rvp\/systems\/#belong$/);
  await expect(page.locator("#belong")).toHaveText("Who belongs where");
  await expect(page.locator(".rvpn-belong")).toContainText("Democratic Party");
  await page.goBack();
  await wholeWeb.getByRole("link", { name: "California State Legislature, Organization" }).click();
  await expect(page.locator("h1")).toHaveText("California State Legislature");
  // Its own small web: the page's system in the middle (not a link to itself), its ties around it, and the same ties in words.
  const web = page.locator("#connections").locator("xpath=ancestor::section").locator(".rvpn-web.mid");
  await expect(web.getByRole("img", { name: "California State Legislature, Organization" })).toBeVisible();
  await expect(page.locator("main")).toContainText("Catherine Blakespear is a member of the California State Legislature.");
  await web.getByRole("link", { name: "Catherine Blakespear, Person" }).click();
  await expect(page.locator("h1")).toHaveText("Catherine Blakespear");
  await expect(page.getByRole("list", { name: "In the same stories" }).locator("li").first()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
  // Keyboard: the first node of a drawing is its middle one.
  await page.goto("/es/rvp/");
  await expect(page.locator(".rvpn-web.whole a.rvpn-node").first()).toHaveAttribute("aria-label", "Gavin Newsom, Persona");
  await expect(page.locator("main")).toContainText("Center for Biological Diversity criticó a la Legislatura del Estado de California.");
  await expect(page.locator("main")).toContainText("Sindicatos de empleados públicos de California se opusieron a Gavin Newsom.");
  // The phone web shows eight of the hub's ties; the home has no list, so the caption leads to the hub's page.
  const left = existsSync("out/rvp/systems/robert-rivas/index.html") ? 15 : 2;
  await page.setViewportSize({ width: 375, height: 812 });
  const more = page.locator(".rvpn-web.phone .rvpn-more");
  await expect(more).toHaveText(`${left} más en la página de Gavin Newsom`);
  expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await more.click();
  await expect(page.locator("h1")).toHaveText("Gavin Newsom");
  await expect(page.locator(".rvpn-web.phone")).toContainText(`${left} más en la lista`);
});

test("rvp news: every name fits its node, renders at 12px or more, and nothing scrolls sideways", async ({ page }) => {
  for (const [width, shown] of [[320, "phone"], [375, "phone"], [600, "mid"], [840, "whole"], [1280, "whole"]] as const) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/rvp/", "/es/rvp/", "/rvp/systems/gavin-newsom/", "/es/rvp/systems/california-state-legislature/"]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const kind = path.includes("/systems/") && shown === "whole" ? "mid" : shown;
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

test("rvp news: the test's other old addresses still redirect", async ({ request }) => {
  for (const [from, to] of [["/rvp/take/", "/personality-test/take/"], ["/es/rvp/result/", "/es/personality-test/result/"], ["/rvp/healer/", "/personality-test/healer/"]]) {
    const r = await request.get(from, { maxRedirects: 0 });
    expect(r.status()).toBe(301);
    expect(r.headers().location).toBe(to);
  }
});

// Who belongs where (Designer 12/4): in a card the party label sits above its members, and no name runs past the card.
test("rvp news: in the belong cards no link passes its card, and a party label is a 48px link", async ({ page }) => {
  for (const width of [375, 840, 1280]) for (const path of ["/rvp/systems/", "/es/rvp/systems/"]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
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
  test.skip(!existsSync("out/rvp/systems/charlie-kirk/index.html"), "the published snapshot has no ended tie");
  await page.goto("/rvp/systems/charlie-kirk/");
  await expect(page.locator(".rvpn-web")).toHaveCount(0); // only ended ties: the list, no drawing
  await expect(page.locator("main")).toContainText("Charlie Kirk was a member of Turning Point USA until September 10, 2025.");
  await expect(page.locator("main")).toContainText("Charlie Kirk backed Donald Trump until September 10, 2025.");
  await page.goto("/es/rvp/systems/turning-point-usa/");
  await expect(page.locator("main")).toContainText("Charlie Kirk fue integrante de Turning Point USA hasta el 10 de septiembre de 2025.");
  await expect(page.locator(".rvpn-web a.rvpn-node").first()).toBeAttached();
  await expect(page.locator('.rvpn-web [aria-label^="Charlie Kirk"]')).toHaveCount(0);
  for (const [path, label, line] of [["/rvp/systems/", "Former members", "Tucker Carlson, until April 24, 2023"], ["/es/rvp/systems/", "Exintegrantes", "Tucker Carlson, hasta el 24 de abril de 2023"]]) {
    await page.goto(path);
    const row = page.locator(".rvpn-belong > .ds-card", { hasText: "Fox News" }).locator("dl > div").last();
    await expect(row.locator("dt")).toHaveText(label);
    expect((await row.locator("dt").boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await expect(row.locator("dd")).toHaveText([line]);
  }
});
