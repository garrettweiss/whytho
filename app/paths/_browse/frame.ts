import type { responseSummary } from "./response-summary";

export function responseFrame(summary: ReturnType<typeof responseSummary>) {
  const { rate, answered, total, known } = summary;
  const color =
    rate === null
      ? "unknown"
      : rate >= 75
        ? "green"
        : rate >= 40
          ? "yellow"
          : "red";
  const label = {
    green: "Good",
    yellow: "Neutral",
    red: "Bad",
    unknown: "No rate",
  }[color];
  const range = {
    green: "Good response rate · 75% or higher",
    yellow: "Neutral response rate · 40% to under 75%",
    red: "Bad response rate · Below 40%",
    unknown: "No response rate",
  }[color];
  const record = !total
    ? "No questions yet"
    : !known
      ? "Response status unavailable"
      : answered.toLocaleString("en-US") +
        " of " +
        total.toLocaleString("en-US") +
        " " +
        (total === 1 ? "question" : "questions") +
        " with an official response";
  return {
    "data-response": color,
    "data-label": rate === null ? label : label + " rate",
    "data-badge": rate === null ? "No rate" : label + " response rate",
    "data-range": range,
    "data-record": record,
  };
}
