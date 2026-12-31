import type { Person } from "../records";
import type { Area } from "../_issues/geography";
import { represents } from "../_issues/representation";
import { FEDERAL_LEGISLATIVE_OFFICES } from "../../../lib/directory/scope";

export function nationalOfficial(p: Pick<Person, "office" | "level">) {
  return (
    p.office === "Governor" ||
    p.level === "Federal executive" ||
    FEDERAL_LEGISLATIVE_OFFICES.includes(p.office)
  );
}

export function inBrowseArea(p: Person, area: Area) {
  return area.state ? represents(p, area) : nationalOfficial(p);
}
