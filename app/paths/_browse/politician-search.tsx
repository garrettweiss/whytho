"use client";
import { useEffect, useState } from "react";
import { findFaces } from "./find";
import type { Area } from "../_issues/geography";

export function PoliticianSearch({
  area,
  issue,
  term,
}: {
  area: Area;
  issue: string;
  term: string;
}) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<
    Awaited<ReturnType<typeof findFaces>>["items"]
  >([]);
  useEffect(() => {
    if (query.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      findFaces(area, query, 0, issue, "")
        .then((page) => {
          if (active) setMatches(page.items.slice(0, 6));
        })
        .catch(() => {});
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [area, issue, query]);
  return (
    <>
      <input
        name="q"
        type="search"
        aria-label="Search questions or politicians"
        placeholder="Search questions or politicians"
        defaultValue={term}
        maxLength={100}
        autoComplete="off"
        list="browse-politicians"
        onChange={(e) => {
          setMatches([]);
          setQuery(e.target.value.trim());
        }}
      />
      <datalist id="browse-politicians">
        {matches.map((p) => (
          <option key={p.slug} value={p.name}>
            {[p.office, p.location].filter(Boolean).join(" · ")}
          </option>
        ))}
      </datalist>
    </>
  );
}
