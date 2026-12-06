import { test } from "node:test";
import assert from "node:assert/strict";
import { match, orderFor } from "../src/rvp/account/order.ts";

const map = [{ facet: "V.Moral", term: "housing", weight: 1 }, { facet: "R.Physical", term: "jobs", weight: 0.5 }];
const s = (id: string, terms: string[]) => ({ id, terms });
const stories = [s("a", []), s("b", ["jobs"]), s("c", ["housing"]), s("d", ["housing", "jobs"]), s("e", ["climate"])];

test("match sums score x weight over the story's topics", () => {
  assert.equal(match(["housing", "jobs"], { "V.Moral": 80, "R.Physical": 40 }, map), 0.8 + 0.2);
  assert.equal(match(["climate"], { "V.Moral": 80 }, map), 0);
});
test("best match first, ties keep their order, nothing is dropped", () => {
  const out = orderFor(stories, { "V.Moral": 80, "R.Physical": 40 }, map).map((x) => x.id);
  assert.deepEqual(out, ["d", "c", "b", "a", "e"]);
  assert.equal(out.length, stories.length);
});
test("signed out or no map: the order is unchanged", () => {
  assert.deepEqual(orderFor(stories, null, map).map((x) => x.id), ["a", "b", "c", "d", "e"]);
  assert.deepEqual(orderFor(stories, { "V.Moral": 80 }, []).map((x) => x.id), ["a", "b", "c", "d", "e"]);
});
