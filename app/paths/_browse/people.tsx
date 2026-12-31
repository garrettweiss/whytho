"use client";
import { useEffect, useRef, useState } from "react";
import { FollowPoliticianButton } from "@/components/home/home-following";
import { Portrait } from "../actions";
import { Ask } from "../_issues/ask";
import type { PoliticianRecord } from "./response-summary";

import { responseFrame } from "./frame";
export function People({
  people,
  scope,
}: {
  people: PoliticianRecord[];
  scope: string;
}) {
  const [limit, expand] = useState(12);
  const [auto, toggle] = useState(true);
  const sentinel = useRef<HTMLButtonElement>(null);
  const more = limit < people.length;
  useEffect(() => {
    if (!more || !auto || !sentinel.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) expand((n) => n + 12);
      },
      { rootMargin: "250px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [limit, auto, more]);
  return (
    <>
      {people.length > 12 && (
        <div className="recordTools">
          <label>
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => toggle(e.target.checked)}
            />{" "}
            Load as I scroll
          </label>
        </div>
      )}
      <ul
        className="portraitGrid tabPeople"
        data-colors="true"
        aria-label="Politicians"
      >
        {people.slice(0, limit).map((p) => {
          const profile = "/paths/browse/official/" + p.slug + scope;
          const location = [
            p.district &&
              (p.office === "Mayor"
                ? p.district
                : p.district.replace(/^(?:district )?/i, "District ")),
            p.place,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={p.id}>
              <a
                href={profile}
                className="recordPhoto"
                {...responseFrame(p.summary)}
                aria-label={p.full_name}
              >
                {p.photo_url?.startsWith("https://") ? (
                  <Portrait src={p.photo_url} initials={p.full_name[0] ?? ""} />
                ) : (
                  p.full_name[0]
                )}
              </a>
              <p>{p.office}</p>
              <div className="recordName">
                <h2>
                  <a href={profile}>{p.full_name}</a>
                </h2>
              </div>
              <p>{location}</p>
              {p.party && <p className="party">{p.party}</p>}
              <FollowPoliticianButton person={p} />
              <div className="weeklyRecord">
                {p.weekly.total > 0 && (
                  <b>
                    {!p.weekly.known
                      ? "Response status unavailable"
                      : p.weekly.answered
                        ? "Official response recorded this week"
                        : "No official response recorded"}
                  </b>
                )}
                {p.summary.total > 0 ? (
                  <a className="text" href={profile}>
                    View {p.summary.total}{" "}
                    {p.summary.total === 1 ? "question" : "questions"}
                  </a>
                ) : (
                  <b>No questions yet</b>
                )}
                <Ask
                  nationalOnly={
                    new URLSearchParams(scope).get("state") === "all"
                  }
                  style="text"
                  label={
                    p.summary.total ? "Ask a question" : "Be the first to ask"
                  }
                  initial={{
                    id: p.id,
                    slug: p.slug,
                    name: p.full_name,
                    office: p.office + " · " + location,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {more && (
        <div className="recordMore">
          <button
            className="primary"
            ref={sentinel}
            onClick={() => expand((n) => n + 12)}
          >
            Load more politicians
          </button>
        </div>
      )}
    </>
  );
}
