import type { Person } from "./records";
export function where(p: Person) {
  return [
    p.office,
    p.district
      ? p.office === "Mayor"
        ? p.district
        : /^district /i.test(p.district)
          ? p.district
          : "District " + p.district
      : "",
    p.place,
  ]
    .filter(Boolean)
    .join(" · ");
}
export function date(week: number) {
  const d = new Date(Date.UTC(Math.floor(week / 100), 0, 4));
  d.setUTCDate(4 - ((d.getUTCDay() + 6) % 7) + 7 * ((week % 100) - 1));
  return d.toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
