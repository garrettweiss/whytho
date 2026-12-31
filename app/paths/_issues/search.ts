"use server";
import { nationalOfficial } from "../_browse/scope";
import { records } from "../records";
import { where } from "../model";

export async function recipients(input: string, nationalOnly = false) {
  if (typeof input !== "string" || input.length > 100) return [];
  const term = input.trim().toLowerCase();
  if (term.length < 2) return [];
  const { people } = await records();
  return (nationalOnly ? people.filter(nationalOfficial) : people)
    .filter((p) =>
      [p.full_name, p.code, where(p)].join(" ").toLowerCase().includes(term),
    )
    .sort(
      (a, b) =>
        Number(b.full_name.toLowerCase().startsWith(term)) -
          Number(a.full_name.toLowerCase().startsWith(term)) ||
        a.full_name.localeCompare(b.full_name),
    )
    .slice(0, 12)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.full_name,
      office: where(p),
    }));
}
