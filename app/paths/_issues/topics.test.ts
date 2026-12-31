import { test } from "node:test";
import assert from "node:assert/strict";
import { priorities, issueList, issueMatches } from "./topics";

test("priority links persist in empty areas and additional issues require matches", () => {
  assert.deepEqual(issueList([]), [...priorities]);
  assert.deepEqual(issueList([{ body: "flood prevention" }]), [
    ...priorities,
    "Flooding",
  ]);
});
test("ICE is an acronym and not a substring or a weather term", () => {
  for (const t of ["Immigration", "ice"]) {
    assert.equal(issueMatches("ICE", t), true);
    assert.equal(issueMatches("office", t), false);
    assert.equal(issueMatches("ice", t), false);
  }
});
test("short labels search the original issues", () => {
  const words = [
    "cost of living",
    "jobs",
    "healthcare",
    "housing",
    "immigration",
    "corruption",
    "environmental",
  ];
  priorities.forEach((label, i) => assert.ok(issueMatches(words[i]!, label)));
});
