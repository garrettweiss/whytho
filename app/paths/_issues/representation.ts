import type { Person } from "../records";
import type { Area } from "./geography";

// A place name alone can't identify a resident's legislative district.
// House seats in these states cover the entire state in the 119th Congress.
const atLarge = new Set(["AK", "DE", "ND", "SD", "VT", "WY"]);
export function represents(
  p: Pick<Person, "code" | "office" | "level" | "district">,
  { state, city, county }: Area,
) {
  if (!state) return true;
  if (state !== p.code) return false;
  if (!city && !county) return true;
  if (p.office === "Mayor")
    return !!city && p.district?.toLowerCase() === city.toLowerCase();
  return (
    p.level === "Statewide" ||
    p.office === "U.S. Senator" ||
    (p.office === "U.S. Representative" && atLarge.has(state))
  );
}
