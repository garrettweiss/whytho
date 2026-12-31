"use client";
import {
  FollowPoliticianButton,
  useFollowedPoliticians,
} from "@/components/home/home-following";

export function Following() {
  const people = useFollowedPoliticians();
  if (!people.length) return null;
  return (
    <details className="savedPeople">
      <summary>Following ({people.length})</summary>
      {people.map((p) => (
        <div key={p.id}>
          <a href={"/paths/browse/official/" + p.slug}>
            {p.full_name}
            <small>{[p.office, p.state].filter(Boolean).join(" · ")}</small>
          </a>
          <FollowPoliticianButton person={p} />
        </div>
      ))}
    </details>
  );
}
