import { test } from "node:test";
import assert from "node:assert/strict";
import { voteChange, rankQuestions } from "./score";
import { searchPlaces, countyCities } from "./geography";
test("Switching direction changes the score by two, repeating removes the vote", () => {
  for (const dir of [-1, 1] as const) {
    assert.deepEqual(voteChange(0, dir), { next: dir, delta: dir });
    assert.deepEqual(voteChange(-dir, dir), { next: dir, delta: 2 * dir });
    assert.deepEqual(voteChange(dir, dir), { next: 0, delta: -dir });
  }
});
test("The active week leads, then net score and recency", () => {
  const rows = [
    { week_number: 202647, net_upvotes: 3, created_at: "a" },
    { week_number: 202648, net_upvotes: 1, created_at: "b" },
    { week_number: 202648, net_upvotes: 1, created_at: "c" },
  ];
  assert.deepEqual(
    [...rows].sort(rankQuestions(202648)).map((r) => r.created_at),
    ["c", "b", "a"],
  );
  assert.deepEqual(
    [...rows].sort(rankQuestions(202649)).map((r) => r.created_at),
    ["a", "c", "b"],
  );
});
test("Place search distinguishes state, county, city and multi-county matches", () => {
  assert.equal(searchPlaces("California", "")[0]?.state, "CA");
  assert.equal(searchPlaces("Alameda County", "")[0]?.county, "Alameda County");
  assert.ok(countyCities("CA", "Alameda County").has("Oakland"));
  assert.ok(!countyCities("CA", "Alameda County").has("San Francisco"));
  const hits = searchPlaces("Austin, TX", "").filter(
    (p) => p.city === "Austin",
  );
  assert.ok(hits.some((p) => p.county === "Travis County"));
  assert.ok(hits.some((p) => p.county === "Williamson County"));
});
test("Area type narrows suggestions without needing a state first", () => {
  const state = searchPlaces("New York", "", "State");
  assert.equal(state.length, 1);
  assert.equal(state[0]?.state, "NY");
  const cities = searchPlaces("San Francisco", "", "City");
  assert.ok(cities.some((p) => p.city === "San Francisco"));
  assert.ok(cities.every((p) => p.city));
  const counties = searchPlaces("San Francisco", "", "County");
  assert.ok(counties.some((p) => p.county === "San Francisco County"));
  assert.ok(counties.every((p) => p.county && !p.city));
});
