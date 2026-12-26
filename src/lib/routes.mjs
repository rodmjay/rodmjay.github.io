// Every page's twin in the other language, for the EN/ES menu and hreflang. A page with no twin falls back to the
// other language's section index (the menu does that on its own).
import { loadBlog } from "./blog.mjs";
import { loadRecipes } from "./recipes.mjs";
import { loadQuotes, quoteUrl } from "./quotes.mjs";
import { dict } from "./site.mjs";

let memo;
export function altMap() {
  return (memo ||= (async () => {
    const map = { "/": "/es/", "/es/": "/", "/privacy/": "/privacy/es/", "/privacy/es/": "/privacy/",
      "/remove/": "/es/remove/", "/es/remove/": "/remove/", "/remove/confirm/": "/es/remove/confirm/", "/es/remove/confirm/": "/remove/confirm/",
      "/quotes/": "/es/quotes/", "/es/quotes/": "/quotes/",
      "/ebooks/": "/es/ebooks/", "/es/ebooks/": "/ebooks/",
      "/white-papers/": "/es/white-papers/", "/es/white-papers/": "/white-papers/",
      "/about/": "/es/about/", "/es/about/": "/about/", };
    const blog = await loadBlog();
    for (const l of blog.lists) map[l.path] = l.otherPath;
    for (const p of blog.posts) if (p.url) map[p.url] = p.twinUrl;
    const recipes = await loadRecipes();
    for (const l of recipes.lists) map[l.path] = l.otherPath;
    for (const r of recipes.recipes) map[r.url] = r.twinUrl;
    for (const q of (await loadQuotes()).quotes) { map[quoteUrl("en", q.slug)] = quoteUrl("es", q.slug); map[quoteUrl("es", q.slug)] = quoteUrl("en", q.slug); }
    for (const { slug } of dict("en").papers.list) { map[`/white-papers/${slug}/`] = `/es/white-papers/${slug}/`; map[`/es/white-papers/${slug}/`] = `/white-papers/${slug}/`; }
    // Discover SLC is its own product with its own shell and language menu (src/app/(slc), Rod 11/27), so not here.
    return map;
  })());
}
