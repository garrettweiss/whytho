// Each link runs a whole-word search over public question text, not a stored category.
export const priorities = [
  "Living costs",
  "Jobs & economy",
  "Health care",
  "Housing",
  "Immigration",
  "Ethics",
  "Environment",
] as const;
const queries: Record<string, string[]> = {
  "Living costs": [
    "cost of living",
    "living costs",
    "inflation",
    "grocery prices",
    "food prices",
    "cost of groceries",
    "energy bills",
    "utility bills",
  ],
  "Jobs & economy": [
    "job",
    "jobs",
    "economy",
    "economic growth",
    "unemployment",
    "wages",
    "employment",
  ],
  "Health care": [
    "healthcare",
    "health care",
    "Medicare",
    "Medicaid",
    "health insurance",
    "prescription drugs",
  ],
  Housing: [
    "housing",
    "rent",
    "renters",
    "mortgage",
    "home prices",
    "homelessness",
  ],
  Immigration: [
    "immigration",
    "immigrant",
    "immigrants",
    "deportations",
    "deportation",
    "ICE",
    "asylum",
  ],
  Ethics: [
    "ethics",
    "corruption",
    "conflict of interest",
    "conflicts of interest",
    "bribery",
    "lobbying",
    "insider trading",
  ],
  Environment: [
    "environment",
    "environmental",
    "pollution",
    "emissions",
    "clean air",
    "climate change",
    "clean water",
    "conservation",
  ],
  Schools: ["school", "schools", "education", "teachers"],
  Taxes: ["tax", "taxes", "taxation"],
  Transit: [
    "public transit",
    "public transportation",
    "bus service",
    "rail service",
  ],
  Roads: ["roads", "bridges", "highways"],
  Flooding: ["flooding", "flood prevention", "flood control"],
  Safety: ["public safety", "violent crime", "policing"],
  "Child care": ["child care", "childcare", "daycare"],
  Elections: ["elections", "voting rights", "ballot access"],
  Energy: ["electricity", "energy", "power grid"],
};
const filters = new Map(
  Object.entries(queries).map(([key, terms]) => {
    const pattern = new RegExp(
      "\\b(?:" + terms.filter((t) => t !== "ICE").join("|") + ")\\b",
      "i",
    );
    return [
      key.toLowerCase(),
      (body: string) =>
        pattern.test(body) || (key === "Immigration" && /\bICE\b/.test(body)),
    ];
  }),
);
export function issueMatches(body: string, term: string) {
  const key = term.toLowerCase();
  if (key === "ice") return /\bICE\b/.test(body);
  return filters.get(key)?.(body) ?? body.toLowerCase().includes(key);
}
export function issueList(rows: readonly { body: string }[]) {
  return Object.keys(queries).filter(
    (t) =>
      priorities.some((p) => p === t) ||
      rows.some((q) => issueMatches(q.body, t)),
  );
}
