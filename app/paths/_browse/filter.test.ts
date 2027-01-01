import { test } from "node:test";
import assert from "node:assert/strict";
import { topicsFor, facePage } from "./filter";
import type { Person, Question } from "../records";
const sf = {
  state: "CA",
  city: "San Francisco",
  county: "San Francisco County",
};
const mayor = {
  id: "mayor",
  code: "CA",
  district: sf.city,
  office: "Mayor",
  slug: "daniel-lurie",
  full_name: "Daniel Lurie",
} as Person;
const senator = {
  id: "senate",
  code: "CA",
  office: "U.S. Senator",
  slug: "alex-padilla",
  full_name: "Alex Padilla",
} as Person;
const official = { ...mayor, id: "other", slug: "other", district: "Oakland" };
const rows = [
  { person: senator, body: "housing", week_number: 202652, net_upvotes: 5 },
  { person: mayor, body: "flooding", week_number: 202648, net_upvotes: 1 },
] as Question[];
test("City portraits prioritize the mayor and narrow to recipients by topic", () => {
  const faces = (filter: string) =>
    facePage([official, senator, mayor], rows, sf, "", 0, filter, "").items.map(
      (p) => p.slug,
    );
  assert.deepEqual(faces(""), [mayor.slug, senator.slug]);
  assert.deepEqual(faces("Housing"), [senator.slug]);
  assert.deepEqual(faces("Flooding"), [mayor.slug]);
});
test("Politician search finds the mayor by name within the active area", () => {
  const page = facePage(
    [official, senator, mayor],
    rows,
    sf,
    "Daniel Lurie",
    0,
    "",
    "",
  );
  assert.deepEqual(
    page.items.map((p) => p.slug),
    [mayor.slug],
  );
});
test("Topics count matching questions once and omit unsupported topics", () => {
  assert.deepEqual(
    topicsFor([
      { body: "flooding and flood control" },
      { body: "flooding" },
      { body: "unclassified" },
    ]),
    [{ title: "Flooding", count: 2 }],
  );
});
test("National portraits and search exclude local and state legislative officeholders", () => {
  const all = { state: "", city: "", county: "" };
  const president = {
    ...senator,
    id: "potus",
    office: "President",
    level: "Federal executive",
    slug: "president",
    full_name: "President",
  } as Person;
  const stateAG = {
    ...mayor,
    office: "Attorney General",
    level: "Statewide",
  } as Person;
  const gov = {
    ...mayor,
    id: "gov",
    slug: "governor",
    full_name: "Governor",
    office: "Governor",
  };
  const search = (term: string, offset = 0) =>
    facePage(
      [mayor, stateAG, gov, senator, president],
      rows,
      all,
      term,
      offset,
      "",
      mayor.slug,
    ).items.map((p) => p.slug);
  assert.deepEqual(search(""), [senator.slug, gov.slug, president.slug]);
  assert.deepEqual(search("Daniel Lurie"), []);
  assert.deepEqual(search("", 1), [gov.slug, president.slug]);
});
import { answeredWeek, responseSummary } from "./response-summary";
test("Every question counts once, regardless of votes or number of official answers", () => {
  const direct = { answer_type: "direct" };
  const team = { answer_type: "team_statement" };
  const questions = [
    { responses: [direct, team], net_upvotes: 0 },
    { responses: [], net_upvotes: 1 },
    { responses: [team], net_upvotes: 12 },
    { responses: [], net_upvotes: -1 },
  ];
  assert.deepEqual(responseSummary(questions, true), {
    total: 4,
    answered: 2,
    known: true,
    rate: 50,
  });
  assert.equal(responseSummary([], true).rate, null);
  assert.equal(responseSummary([{ responses: [] }], true).rate, 0);
  assert.equal(responseSummary([{ responses: null }], false).rate, null);
});

import { responseFrame } from "./frame";
test("Response ranges distinguish low, medium, high and missing response rates", () => {
  assert.deepEqual(
    [null, 0, 39.9, 40, 74.99, 75, 100].map(
      (v) =>
        responseFrame({ rate: v, answered: 0, total: 0, known: true })[
          "data-response"
        ],
    ),
    ["unknown", "red", "red", "yellow", "yellow", "green", "green"],
  );
});
test("Low rates show only the response record during launch", () => {
  const frame = responseFrame(responseSummary([{ responses: [] }], true));
  assert.deepEqual(frame, {
    "data-response": "red",
    "data-range": "Official responses",
    "data-record": "0 of 1 question with an official response",
  });
});
test("Filtering by issue does not change the all-question response rate", () => {
  const all = [
    { ...rows[1], responses: [] },
    { ...rows[1], body: "housing", responses: [{ answer_type: "direct" }] },
  ] as Question[];
  assert.equal(
    facePage([mayor], all, sf, "", 0, "Flooding", "").items[0]?.summary.rate,
    50,
  );
});
test("Portrait descriptions give the range and count, including missing data", () => {
  const summary = responseSummary(
    [{ responses: [{ answer_type: "direct" }] }, { responses: [] }],
    true,
  );
  assert.deepEqual(responseFrame(summary), {
    "data-response": "yellow",
    "data-label": "Neutral rate",
    "data-badge": "Neutral response rate",
    "data-range": "Neutral response rate · 40% to under 75%",
    "data-record": "1 of 2 questions with an official response",
  });
  assert.equal(
    responseFrame(responseSummary([], true))["data-record"],
    "No questions yet",
  );
  assert.equal(
    responseFrame(responseSummary([{ responses: null }], false))["data-record"],
    "Response status unavailable",
  );
});

import { issueLabel, issueKey } from "./issue-labels";
import { issueList } from "../_issues/topics";
test("Browse issue labels preserve existing filters and accept the displayed names", () => {
  assert.equal(issueLabel("Living costs"), "Cost of living");
  assert.equal(issueKey("cost of living"), "Living costs");
  const terms =
    "education public transit roads flooding policing daycare elections energy taxes";
  for (const key of issueList([{ body: terms }]))
    assert.equal(issueKey(issueLabel(key)), key);
  assert.equal(issueKey("a different search"), "a different search");
});

test("Only a recorded official response reveals the original question week", () => {
  const week_number = 202648;
  for (const responses of [null, []])
    assert.equal(answeredWeek({ week_number, responses }), null);
  for (const answer_type of ["direct", "team_statement"])
    assert.equal(
      answeredWeek({ week_number, responses: [{ answer_type }] }),
      "Nov 23, 2026",
    );
});
