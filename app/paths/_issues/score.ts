export function voteChange(previous: number, direction: 1 | -1) {
  const next = previous === direction ? 0 : direction;
  return { next, delta: next - previous };
}
type Ranked = { week_number: number; net_upvotes: number; created_at: string };
export function rankQuestions(week: number) {
  return (a: Ranked, b: Ranked) =>
    Number(b.week_number === week) - Number(a.week_number === week) ||
    b.net_upvotes - a.net_upvotes ||
    b.created_at.localeCompare(a.created_at);
}
