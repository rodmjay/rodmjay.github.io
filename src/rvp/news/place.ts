// Where a story happened, and the visitor's own place (design/specs/rvp-news.md "Local, State, Country").
// The visitor's choice lives only in this browser's localStorage; nothing about it is sent anywhere.
import type { Story } from "./data";

export type Place = { state: string; city: string };
export type Sections = { local: Story[]; state: Story[]; country: Story[]; other: Story[] };

const N: Record<string, [string, string]> = {
  AL: ["Alabama", "Alabama"], AK: ["Alaska", "Alaska"], AZ: ["Arizona", "Arizona"], AR: ["Arkansas", "Arkansas"], CA: ["California", "California"],
  CO: ["Colorado", "Colorado"], CT: ["Connecticut", "Connecticut"], DE: ["Delaware", "Delaware"], DC: ["District of Columbia", "Distrito de Columbia"],
  FL: ["Florida", "Florida"], GA: ["Georgia", "Georgia"], HI: ["Hawaii", "Hawái"], ID: ["Idaho", "Idaho"], IL: ["Illinois", "Illinois"], IN: ["Indiana", "Indiana"],
  IA: ["Iowa", "Iowa"], KS: ["Kansas", "Kansas"], KY: ["Kentucky", "Kentucky"], LA: ["Louisiana", "Luisiana"], ME: ["Maine", "Maine"], MD: ["Maryland", "Maryland"],
  MA: ["Massachusetts", "Massachusetts"], MI: ["Michigan", "Míchigan"], MN: ["Minnesota", "Minnesota"], MS: ["Mississippi", "Misisipi"], MO: ["Missouri", "Misuri"],
  MT: ["Montana", "Montana"], NE: ["Nebraska", "Nebraska"], NV: ["Nevada", "Nevada"], NH: ["New Hampshire", "Nuevo Hampshire"], NJ: ["New Jersey", "Nueva Jersey"],
  NM: ["New Mexico", "Nuevo México"], NY: ["New York", "Nueva York"], NC: ["North Carolina", "Carolina del Norte"], ND: ["North Dakota", "Dakota del Norte"],
  OH: ["Ohio", "Ohio"], OK: ["Oklahoma", "Oklahoma"], OR: ["Oregon", "Oregón"], PA: ["Pennsylvania", "Pensilvania"], RI: ["Rhode Island", "Rhode Island"],
  SC: ["South Carolina", "Carolina del Sur"], SD: ["South Dakota", "Dakota del Sur"], TN: ["Tennessee", "Tennessee"], TX: ["Texas", "Texas"], UT: ["Utah", "Utah"],
  VT: ["Vermont", "Vermont"], VA: ["Virginia", "Virginia"], WA: ["Washington", "Washington"], WV: ["West Virginia", "Virginia Occidental"], WI: ["Wisconsin", "Wisconsin"], WY: ["Wyoming", "Wyoming"],
};
export const stateName = (code: string, lang: "en" | "es") => N[code.replace(/^US-/, "")]?.[lang === "es" ? 1 : 0] ?? code;

/** The states and, per state, the cities that at least one story is tagged with, so the pickers offer only what has stories. */
export function placesIn(stories: Story[]) {
  const states = new Set<string>(), cities = new Map<string, Set<string>>();
  for (const s of stories) {
    if (!s.place.region) continue;
    states.add(s.place.region);
    if (s.place.locality) cities.set(s.place.region, (cities.get(s.place.region) ?? new Set()).add(s.place.locality));
  }
  return { states: [...states], cities };
}

/** Every story lands in exactly one section, by its most specific tag; nothing is hidden. Without a place there are only Country and Other places. */
export function sectionsFor(stories: Story[], p: Place | null): Sections {
  const out: Sections = { local: [], state: [], country: [], other: [] };
  for (const s of stories) {
    const { region, locality, country } = s.place;
    if (p?.city && region === p.state && locality === p.city) out.local.push(s);
    else if (p?.state && region === p.state) out.state.push(s);
    else if (country === "US" && !region) out.country.push(s);
    else out.other.push(s);
  }
  return out;
}

const KEY = "rvp-place";
export const loadPlace = (): Place | null => {
  try { const p = JSON.parse(localStorage.getItem(KEY) ?? "null"); return p && typeof p.state === "string" ? { state: p.state, city: typeof p.city === "string" ? p.city : "" } : null; } catch { return null; }
};
export const savePlace = (p: Place | null) => { try { p ? localStorage.setItem(KEY, JSON.stringify(p)) : localStorage.removeItem(KEY); } catch { /* private mode: the choice just doesn't persist */ } };
