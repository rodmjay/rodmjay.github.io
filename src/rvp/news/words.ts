// The pages' own words (i18n rvpNews and the 404's), handed down by the server route as props, so the browser bundle
// carries these and not the whole site's dictionaries.
import type en from "../../../i18n/en.json";
import type { Lang } from "./data";

export type NewsWords = typeof en.rvpNews & { notFound: typeof en.notFound };
const W: Partial<Record<Lang, NewsWords>> = {};
export const setWords = (lang: Lang, w: NewsWords) => { W[lang] = w; };
export const words = (lang: Lang) => W[lang] as NewsWords;
