import { date } from "../model";
import { calculateResponseRate } from "../../../lib/profile/helpers";
import type { Person, Question } from "../records";

type Row = { responses: { answer_type: string }[] | null };
export function answeredWeek(q: Row & { week_number: number }) {
  return q.responses?.length ? date(q.week_number) : null;
}

export function responseSummary(rows: Row[], available: boolean) {
  const known = available && rows.every((q) => q.responses !== null);
  const answered = rows.filter((q) => q.responses?.length).length;
  const total = rows.length;
  return {
    total,
    answered,
    known,
    rate: known ? calculateResponseRate(answered, total) : null,
  };
}

export function politicianRecord(
  p: Person,
  rows: Question[],
  week: number,
  available: boolean,
) {
  const {
    id,
    slug,
    full_name,
    office,
    state,
    photo_url,
    place,
    district,
    party,
  } = p;
  const weekly = rows.filter((q) => q.week_number === week);
  return {
    id,
    slug,
    full_name,
    office,
    state,
    photo_url,
    place,
    district,
    party: party?.trim() || congressParty(slug),
    summary: responseSummary(rows, available),
    weekly: responseSummary(weekly, available),
  };
}
export type PoliticianRecord = ReturnType<typeof politicianRecord>;

// Missing affiliations only. Joined confirmed profile slugs in the 2026-11-22
// Congress roster check to Bioguide IDs and seats for terms active 2026-12-30.
// https://unitedstates.github.io/congress-legislators/legislators-current.json
import affiliations from "./congress-party.json";
function congressParty(slug: string) {
  const record = (affiliations as Record<string, string[]>)[slug];
  return record?.[1] && new Date().toISOString().slice(0, 10) < record[1]
    ? record[0]
    : null;
}
