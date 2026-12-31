import { responseSummary } from "./response-summary";
import type { Person, Question } from "../records";
import { issueList, issueMatches } from "../_issues/topics";
import { findPeople } from "../_edition/match";

import type { Area } from "../_issues/geography";
import { inBrowseArea } from "./scope";

export const other = "Other questions";
export function topicsFor(rows: Pick<Question, "body">[]) {
  return issueList(rows).flatMap((title) => {
    const count = rows.reduce(
      (n, q) => n + Number(issueMatches(q.body, title)),
      0,
    );
    return count ? [{ title, count }] : [];
  });
}

export function face(p: Person) {
  const location = p.office === "Mayor" ? p.district : p.code;
  return {
    slug: p.slug,
    name: p.full_name,
    photo: p.photo_url,
    office: p.office,
    location,
  };
}
export function facePage(
  people: Person[],
  rows: Question[],
  area: Area,
  query: string,
  offset: number,
  issue: string,
  pinned: string,
) {
  const allRows = Map.groupBy(rows, (q) => q.person.id);
  if (issue) {
    const topics = issue === other ? issueList(rows) : [];
    rows = rows.filter((q) =>
      issue === other
        ? !topics.some((t) => issueMatches(q.body, t))
        : issueMatches(q.body, issue),
    );
  }
  const order = new Map(
    Array.from(new Set(rows.map((q) => q.person.id)), (id, i) => [id, i]),
  );
  const local = people.filter(
    (p) =>
      inBrowseArea(p, area) && (!issue || order.has(p.id) || p.slug === pinned),
  );
  const score = (p: Person) =>
    Number(p.slug === pinned) * 8 +
    Number(!!area.city && p.office === "Mayor") * 4 +
    Number(order.has(p.id)) * 2 +
    Number(!!p.photo_url);
  const ranked = query
    ? findPeople(local, query)
    : local.sort(
        (a, b) =>
          score(b) - score(a) ||
          (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity) ||
          a.full_name.localeCompare(b.full_name),
      );
  return {
    items: ranked.slice(offset, offset + 16).map((p) => ({
      ...face(p),
      summary: responseSummary(allRows.get(p.id) ?? [], true),
    })),
    more: ranked.length > offset + 16,
  };
}
