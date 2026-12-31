import { test } from "node:test";
import assert from "node:assert/strict";
import { findPeople } from "./match";
const senator = {
  id: "1",
  office: "U.S. Senator",
  district: null,
  place: "California",
  code: "CA",
  full_name: "Adam B. Schiff",
};
const member = {
  ...senator,
  id: "2",
  full_name: "Alexandria Ocasio-Cortez",
  office: "U.S. Representative",
  district: "14",
  place: "New York",
  code: "NY",
};
const people = [senator, member];
test("People matches use directory normalization and skip middle initials", () => {
  for (const query of [
    "Adam Schiff",
    "schiff",
    "Adam B. Schiff",
    "Senator",
    "CA",
  ])
    assert.deepEqual(findPeople(people, query), [senator]);
  for (const query of ["AOC", "Ocasio Cortez", "New York"])
    assert.deepEqual(findPeople(people, query), [member]);
});
test("Topic searches avoid incidental matches inside names", () => {
  const sample = [{ ...senator, full_name: "Alice Brent" }];
  for (const query of ["ICE", "rent", "housing", ""])
    assert.deepEqual(findPeople(sample, query), []);
});
