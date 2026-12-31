import {
  politicianNameRank,
  preparePoliticianName,
} from "../../../lib/search/politician-name";
import type { Person } from "../records";

export function findPeople<
  T extends Pick<
    Person,
    "id" | "full_name" | "code" | "office" | "district" | "place"
  >,
>(people: T[], term: string) {
  const query = preparePoliticianName(term);
  if (!query.words.length) return [];
  return people
    .flatMap((person) => {
      const name = preparePoliticianName(person.full_name);
      const rank = politicianNameRank(name, query);
      // Keep loose typo suggestions out of question results.
      if (
        rank < 4 &&
        (rank !== 2 ||
          name.words.some((word) => word.startsWith(query.words[0]!)))
      )
        return [{ person, rank }];
      const initials = name.words.map((w) => w[0]).join("");
      if (initials.length >= 3 && initials === query.literal)
        return [{ person, rank: 3 }];
      const fields = [person.office, person.district, person.place, person.code]
        .filter(Boolean)
        .join(" ");
      const tokens: string[] = preparePoliticianName(fields).words;
      if (query.words.every((word) => tokens.includes(word)))
        return [{ person, rank: 5 }];
      return [];
    })
    .sort(
      (a, b) =>
        a.rank - b.rank || a.person.full_name.localeCompare(b.person.full_name),
    )
    .map((r) => r.person);
}
