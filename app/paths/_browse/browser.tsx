import Link from "next/link";
import type { ReactNode } from "react";
import type { Person, Question } from "../records";
import { where } from "../model";
import { issueLabel, issueKey } from "./issue-labels";
import { issueMatches } from "../_issues/topics";
import { rankQuestions } from "../_issues/score";
import { AreaPicker } from "../_issues/area-picker";
import type { Area } from "../_issues/geography";
import { MobileResults } from "./mobile";
import { PoliticianSearch } from "./politician-search";
import { Portrait } from "../actions";
import { responseFrame } from "./frame";
import {
  FollowPoliticianButton,
  HomeFollowingProvider,
} from "@/components/home/home-following";
import { People } from "./people";
import { politicianRecord } from "./response-summary";
import { Following } from "./following";
import { Faces } from "./faces";
import { facePage, topicsFor, other } from "./filter";
import { Ask } from "../_issues/ask";

export function Browser({
  area,
  people,
  rows,
  selected,
  issue,
  term,
  sort,
  page,
  week,
  label,
  saved,
  render,
  profileMode,
  available,

  matched,
}: {
  area: Area;
  people: Person[];
  rows: Question[];
  selected?: Person;
  issue: string;
  term: string;
  sort: string;
  page: number;
  week: number;
  label: string;
  saved: string;
  available: boolean;
  profileMode: boolean;

  render: (q: Question) => ReactNode;
  matched: Person[];
}) {
  const scope = { ...area, state: area.state || "all" };

  const person =
    profileMode && selected
      ? politicianRecord(selected, rows, week, available)
      : null;
  const path = person ? "/paths/browse/official/" + person.slug : "/";
  const values = {
    ...scope,
    issue,
    q: term,
    sort,
    person: person ? "" : selected?.slug || "",
  };
  function href(update: Record<string, string> = {}) {
    const params = new URLSearchParams(
      Object.entries({ ...values, ...update }).filter(([, v]) => v),
    );
    return path + "?" + params;
  }
  const ranked = [...rows].sort(rankQuestions(week));
  const initial = facePage(
    people,
    ranked,
    area,
    "",
    0,
    issue,
    selected?.slug || "",
  );
  const searchTerm = issueKey(term);
  const matches = new Set(matched.map((p) => p.id));
  const pool = ranked.filter(
    (q) =>
      (!selected || q.person.id === selected.id) &&
      (!term || matches.has(q.person.id) || issueMatches(q.body, searchTerm)),
  );
  const topics = topicsFor(pool);
  const unlisted = (q: Question) =>
    !topics.some((t) => issueMatches(q.body, t.title));
  const groups = sort === "topic" && !issue;
  const remaining = groups || issue === other ? pool.filter(unlisted) : [];
  const filtered =
    issue === other
      ? remaining
      : issue
        ? pool.filter((q) => issueMatches(q.body, issue))
        : pool;
  const politicians = sort === "politicians";
  const recipientsInView = new Map(
    filtered.map((q) => [q.person.id, q.person]),
  );
  const results = (term ? matched : people).filter(
    (p) =>
      (!issue || recipientsInView.has(p.id)) &&
      (!selected || p.id === selected.id),
  );
  const roster =
    politicians && !term
      ? [
          ...recipientsInView.values(),
          ...results.filter((p) => !recipientsInView.has(p.id)),
        ]
      : results;
  const byPerson = politicians ? Map.groupBy(rows, (q) => q.person.id) : null;
  const total = politicians ? roster.length : filtered.length;

  const active = !!(selected || area.state || issue || term);
  const pages = Math.ceil(filtered.length / 10);
  const current = Math.min(page, Math.max(1, pages));
  const topicLink = ({ title }: { title: string }) => (
    <Link
      prefetch={false}
      scroll={false}
      key={title}
      aria-current={issue === title ? "true" : undefined}
      href={href({ issue: issue === title ? "" : title })}
    >
      {issueLabel(title)}
    </Link>
  );
  const cards = filtered.slice((current - 1) * 10, current * 10);
  const profile = selected
    ? "/paths/browse/official/" +
      selected.slug +
      "?" +
      new URLSearchParams(scope)
    : "";
  const options = selected
    ? [selected]
    : [...new Set(filtered.map((q) => q.person))].slice(0, 5);
  const recipients = options.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.full_name,
    office: where(p),
  }));
  return (
    <HomeFollowingProvider>
      <div
        className={person ? "browseLayout officialLayout" : "browseLayout"}
        id="filters"
      >
        <aside className="browsePanel" aria-label="Browse and filter">
          {person && selected ? (
            <section className="officialOverview">
              <div
                className="recordPhoto"
                tabIndex={0}
                role="img"
                aria-label={person.full_name}
                {...responseFrame(person.summary)}
              >
                {person.photo_url?.startsWith("https://") ? (
                  <Portrait
                    src={person.photo_url}
                    initials={person.full_name[0] ?? ""}
                  />
                ) : (
                  person.full_name[0]
                )}
              </div>
              <div>
                <h1>{person.full_name}</h1>
                <p>{where(selected)}</p>
                {person.party && <b>{person.party}</b>}
                <FollowPoliticianButton person={person} />
              </div>
              {person.summary.known && person.summary.total > 0 && (
                <p className="officialRate">
                  <strong>
                    {person.summary.answered} of {person.summary.total}
                  </strong>{" "}
                  {person.summary.total === 1 ? "question" : "questions"} with
                  an official response
                </p>
              )}
            </section>
          ) : (
            <>
              <section className="placePicker">
                <div className="filterTitle">
                  <h2>My area</h2>
                  {active && (
                    <Link scroll={false} prefetch={false} href="/?state=all">
                      Reset all
                    </Link>
                  )}
                </div>
                <AreaPicker
                  current={area}
                  saved={saved}

                  destination={href()}
                />
              </section>
              <Following />
              <Faces
                collapsed={politicians}
                issue={issue}
                key={JSON.stringify([area, selected?.id, issue, politicians])}
                initial={initial}
                area={area}
                selected={selected?.slug || ""}
                href={href({ person: "" })}
              />
            </>
          )}
          <section className="topicPicker">
            <div className="filterTitle">
              <h2>Issues</h2>
              {issue && (
                <Link
                  prefetch={false}
                  scroll={false}
                  href={href({ issue: "" })}
                >
                  All issues
                </Link>
              )}
            </div>
            {topics.length > 4 && (
              <details
                className={topics.length > 8 ? "manyTopics" : "fewTopics"}
                key={issue}
                open={topics.slice(4).some((t) => t.title === issue)}
              >
                <summary>
                  <span>Show more</span>
                  <span>Show less</span>
                </summary>
              </details>
            )}
            <div className="topicGrid">{topics.map(topicLink)}</div>
            {!topics.length && <p>No matching issues</p>}
          </section>
        </aside>
        <div className="browseResults">
          <MobileResults selection={JSON.stringify([issue, selected?.slug])} />
          <div
            className={
              person || politicians ? "browseHead compactSearch" : "browseHead"
            }
          >
            {!person && (!politicians || area.state || selected) && (
              <h1
                className={
                  !area.state && !selected ? "genericTitle" : undefined
                }
              >
                {selected?.full_name ||
                  area.city ||
                  area.county ||
                  (area.state ? label : "What’s on your mind?")}
              </h1>
            )}
            {!person && selected && (
              <div className="selectedOffice">
                <a href={profile}>{where(selected)}</a>
                <Link
                  scroll={false}
                  prefetch={false}
                  href={href({ person: "" })}
                >
                  All politicians
                </Link>
              </div>
            )}
            <form className="search" action={path}>
              {Object.entries(values).map(
                ([k, v]) =>
                  k !== "q" &&
                  k !== "person" &&
                  v && <input key={k} type="hidden" name={k} value={v} />,
              )}
              {person ? (
                <input
                  type="search"
                  key={term}
                  name="q"
                  aria-label="Search questions"
                  placeholder="Search questions"
                  defaultValue={term}
                  maxLength={100}
                />
              ) : (
                <PoliticianSearch
                  key={JSON.stringify([area, issue, term])}
                  area={area}
                  issue={issue}
                  term={term}
                />
              )}
              <button>Search</button>
            </form>
            <div className="askLine">
              <a href="#filters">Edit filters</a>
              <Ask
                nationalOnly={!area.state}
                style="text"
                initial={selected ? recipients[0] : undefined}
                suggestions={recipients}
              />
            </div>
          </div>
          <div className="browseSort" role="group" aria-label="Browse results">
            {Object.entries({
              "": "Most upvoted",
              topic: "By issue",
              ...(person ? {} : { politicians: "Politicians" }),
            }).map(([value, title]) => (
              <Link
                key={title}
                scroll={false}
                prefetch={false}
                aria-current={sort === value ? "page" : undefined}
                href={href({ sort: value })}
              >
                {title}
              </Link>
            ))}
          </div>
          <section
            aria-live="polite"
            aria-label={
              politicians ? "Filtered politicians" : "Filtered questions"
            }
          >
            {(active || groups) && (
              <div className="browseSummary">
                <strong>
                  {total.toLocaleString("en-US")}{" "}
                  {politicians
                    ? total === 1
                      ? "politician"
                      : "politicians"
                    : total === 1
                      ? "question"
                      : "questions"}
                </strong>
                {issue && (
                  <Link
                    href={href({ issue: "" })}
                    scroll={false}
                    prefetch={false}
                    aria-label={"Remove " + issueLabel(issue)}
                  >
                    {issueLabel(issue)} ×
                  </Link>
                )}
                {term && (
                  <Link
                    href={href({ q: "" })}
                    scroll={false}
                    prefetch={false}
                    aria-label="Clear search"
                  >
                    “{term}” ×
                  </Link>
                )}
              </div>
            )}
            {!politicians && term && !selected && results.length > 0 && (
              <div className="browseMatches">
                {results.slice(0, 3).map((p) => (
                  <Link
                    prefetch={false}
                    scroll={false}
                    key={p.id}
                    href={href({
                      person: p.slug,
                      q: "",
                    })}
                  >
                    {p.full_name} · {where(p)}
                  </Link>
                ))}
              </div>
            )}
            {politicians ? (
              roster.length ? (
                <People
                  key={href()}

                  scope={"?" + new URLSearchParams(scope)}
                  people={roster.map((p) =>
                    politicianRecord(
                      p,
                      byPerson?.get(p.id) ?? [],
                      week,
                      available,
                    ),
                  )}
                />
              ) : (
                <p className="empty">No politicians match these filters.</p>
              )
            ) : !filtered.length ? (
              <div className="empty">
                {person && !term && !issue ? (
                  "No questions yet"
                ) : (
                  <>
                    No questions match these filters.{" "}
                    <Link
                      className="text"
                      href={person ? profile : "/?state=all"}
                    >
                      Reset all
                    </Link>
                  </>
                )}
              </div>
            ) : groups ? (
              [
                ...topics,
                ...(remaining.length
                  ? [{ title: other, count: remaining.length }]
                  : []),
              ].map(({ title, count }) => {
                const first =
                  title === other
                    ? remaining[0]
                    : pool.find((q) => issueMatches(q.body, title));
                return (
                  first && (
                    <section key={title} className="browseGroup">
                      <div className="filterTitle">
                        <h2>{issueLabel(title)}</h2>
                        <Link
                          href={href({ issue: title })}
                          scroll={false}
                          prefetch={false}
                        >
                          View {count === 1 ? "issue" : "all " + count}
                        </Link>
                      </div>
                      {render(first)}
                    </section>
                  )
                );
              })
            ) : (
              <>
                {cards.map((q) => {
                  const tags = issue
                    ? []
                    : topics.filter((t) => issueMatches(q.body, t.title));
                  return (
                    <div className="resultRow" key={q.id}>
                      {tags.length > 0 && (
                        <div className="resultTopics">
                          {tags.map((t) => (
                            <Link
                              key={t.title}
                              prefetch={false}
                              scroll={false}
                              href={href({ issue: t.title })}
                            >
                              {issueLabel(t.title)}
                            </Link>
                          ))}
                        </div>
                      )}
                      {render(q)}
                    </div>
                  );
                })}
              </>
            )}
            {!politicians && !groups && pages > 1 && (
              <div className="pager">
                {current > 1 && (
                  <a href={href({ page: String(current - 1) })}>Previous</a>
                )}
                <span>
                  {current} of {pages}
                </span>
                {current < pages && (
                  <a href={href({ page: String(current + 1) })}>Next page</a>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </HomeFollowingProvider>
  );
}
