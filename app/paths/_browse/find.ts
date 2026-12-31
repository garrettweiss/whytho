"use server";
import { inBrowseArea } from "./scope";
import { facePage } from "./filter";
import { records } from "../records";

import { rankQuestions } from "../_issues/score";
import type { Area } from "../_issues/geography";

export async function findFaces(
  area: Area,
  query: string,
  offset: number,
  issue: string,
  pinned: string,
) {
  if (
    !area ||
    [area.state, area.city, area.county, query, issue, pinned].some(
      (s) => typeof s !== "string" || s.length > 100,
    ) ||
    !Number.isSafeInteger(offset) ||
    offset < 0
  )
    throw Error("Invalid search");
  const { people, questions, week } = await records();
  return facePage(
    people,
    questions
      .filter((q) => inBrowseArea(q.person, area))
      .sort(rankQuestions(week)),
    area,
    query,
    offset,
    issue,
    pinned,
  );
}
