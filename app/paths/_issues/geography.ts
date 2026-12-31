// U.S. Census Bureau 2020 national_county and national_place_by_county tables.
// https://www.census.gov/library/reference/code-lists/ansi.2020.html
// Grouped by state and county, stripping place type suffixes and matching
// the directory's city names. Retain one result per county for split cities.
import data from "./places.json";
import { STATES } from "@/lib/search/states";
const counties: Record<string, Record<string, string[]>> = data;
export function countyCities(code: string, county: string) {
  const entries = counties[code];
  const key =
    entries &&
    Object.keys(entries).find((k) =>
      [k, k.replace(/ County$/, "")].some(
        (v) => v.toLowerCase() === county.toLowerCase(),
      ),
    );
  return new Set(key ? entries?.[key] : []);
}
export type Area = { state: string; city: string; county: string };
const clean = (s: string) =>
  s.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ").trim();
const options = STATES.flatMap(({ code: state, name }) => {
  function entry(city = "", county = "") {
    const label = city || county || name;
    return {
      state,
      city,
      county,
      label,
      text: clean([city, county, state, name].join(" ")),
      key: clean(label),
    };
  }
  return [
    entry(),
    ...Object.entries(counties[state] ?? {}).flatMap(([county, places]) => [
      entry("", county),
      ...places.map((city) => entry(city, county)),
    ]),
  ];
});
export type PlaceKind = "State" | "City" | "County";
export function searchPlaces(input: string, local: string, kind?: PlaceKind) {
  const term = clean(input);
  const parts = term.split(" ").filter(Boolean);
  const last = parts.at(-1);
  const suffix =
    parts.length > 1 && STATES.some((s) => s.code.toLowerCase() === last)
      ? last
      : undefined;
  const rank = (p: (typeof options)[number]) =>
    p.state.toLowerCase() === term ||
    p.key === term ||
    (suffix === p.state.toLowerCase() && p.key === parts.slice(0, -1).join(" "))
      ? 0
      : p.key.startsWith(term + " county")
        ? 1
        : p.key.startsWith(term)
          ? 2
          : p.key.startsWith(parts[0] ?? "")
            ? 3
            : 4;
  const candidates = kind
    ? options.filter((p) =>
        kind === "City"
          ? !!p.city
          : kind === "County"
            ? !!p.county && !p.city
            : !p.city && !p.county,
      )
    : options;
  if (!term) {
    if (!kind || kind === "State")
      return candidates.filter((p) => !p.city && !p.county);
    const sorted = candidates
      .slice()
      .sort(
        (a, b) =>
          Number(b.state === local) - Number(a.state === local) ||
          a.label.localeCompare(b.label) ||
          a.state.localeCompare(b.state),
      );
    return sorted.slice(0, 50);
  }
  const hits = candidates.filter((p) =>
    parts.every((token) => p.text.includes(token)),
  );

  return hits
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        Number(b.state === local) - Number(a.state === local) ||
        Number(!!a.city) - Number(!!b.city) ||
        a.label.length - b.label.length ||
        a.label.localeCompare(b.label),
    )
    .slice(0, 35);
}
