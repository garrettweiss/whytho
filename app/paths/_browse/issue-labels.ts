// Keep existing issue keys in links so saved filters and matching rules still work.
const labels = new Map([
  ["Living costs", "Cost of living"],
  ["Jobs & economy", "Jobs and the economy"],
  ["Ethics", "Government ethics"],
  ["Environment", "Climate and environment"],
  ["Schools", "Education"],
  ["Transit", "Public transit"],
  ["Roads", "Roads and bridges"],
  ["Safety", "Public safety"],
  ["Elections", "Voting and elections"],
]);

export function issueLabel(key: string) {
  return labels.get(key) ?? key;
}

const keys = new Map(
  Array.from(labels, ([key, label]) => [label.toLowerCase(), key]),
);
export function issueKey(input: string) {
  return keys.get(input.toLowerCase()) ?? input;
}
