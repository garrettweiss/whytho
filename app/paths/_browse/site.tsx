import { issueLabel, issueKey } from "../_browse/issue-labels";
import { ResponseTip } from "../_browse/response-tip";
import { responseFrame } from "../_browse/frame";
import { answeredWeek, responseSummary } from "../_browse/response-summary";
import { AreaPicker } from "../_issues/area-picker";
import "../_issues/directions.css";
import { IssueMenu } from "../_issues/issue-menu";
import { Info } from "../_issues/info";
import { issueList, issueMatches } from "../_issues/topics";
import { Ask } from "../_issues/ask";
import "../_issues/six.css";
import "../_edition/edition.css";
import { inBrowseArea } from "../_browse/scope";
import { FollowPoliticianButton } from "@/components/home/home-following";
import { Browser } from "../_browse/browser";
import "../_browse/browse.css";
import { findPeople } from "../_edition/match";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AskQuestionForm } from "@/components/questions/ask-question-form";
import { AnswerMediaDisplay } from "@/components/answers/answer-media-display";
import { safeAnswerMediaUrl } from "@/components/answers/media-url";
import { createClient } from "@/lib/supabase/server";
import { stateByCode } from "@/lib/search/states";
import { calculateResponseRate } from "@/lib/profile/helpers";
import { records, type Person, type Question } from "../records";
import { where } from "../model";
import { Vote, Portrait } from "../actions";

async function preference() {
  const home = (await cookies()).get("why-browse-area")?.value;
  if (home) return home === "none" ? "" : home;
  const saved = (await cookies()).get("why-area")?.value;
  if (saved) return saved;
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user || user.is_anonymous) return "";
  const { data } = await client
    .from("user_profiles")
    .select("city,state_code,county")
    .eq("id", user.id)
    .maybeSingle();
  return [data?.state_code, data?.city, data?.county].join("|");
}
function portrait(p: Person, summary?: ReturnType<typeof responseSummary>) {
  return (
    <span className="portrait" {...(summary ? responseFrame(summary) : {})}>
      {p.photo_url?.startsWith("https://") ? (
        <Portrait
          src={p.photo_url}
          initials={p.full_name
            .split(" ")
            .map((n) => n[0])
            .slice(0, 2)
            .join("")}
        />
      ) : (
        p.full_name
          .split(" ")
          .map((n) => n[0])
          .slice(0, 2)
          .join("")
      )}
    </span>
  );
}
type Props = {
  trail?: string[];
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export default async function Page(props: Props) {
  const trail = props.trail ?? [];
  const [section = "", key] = trail;
  const home = !section;
  const info = section === "about" || section === "involvement";
  if (!(
    home ||
    (info && trail.length === 1) ||
    (trail.length === 2 && ["question", "official", "ask"].includes(section))
  ))
    notFound();
  const args = await props.searchParams;
  const param = (k: string) =>
    typeof args[k] === "string" ? args[k].trim().slice(0, 100) : "";
  const [{ week, people, questions, available }, saved] = await Promise.all([
    records(),
    preference(),
  ]);
  const [homeCode = "", homeCity = "", homeCounty = ""] = saved.split("|");
  const homeState = stateByCode(homeCode);
  const selected =
    section === "question" ? questions.find((q) => q.id === key) : undefined;
  const official =
    selected?.person ||
    (["official", "ask"].includes(section) && key
      ? people.find((p) => p.slug === key)
      : undefined);
  const profilePerson = section === "official" ? official : undefined;
  const implied = (info || home) && !param("state");
  const state = implied ? homeState : stateByCode(param("state"));
  const code = state?.code || "";
  const city = code ? (implied ? homeCity : param("city")) : "";
  const county = code ? (implied ? homeCounty : param("county")) : "";
  const issue = home || profilePerson ? issueKey(param("issue")) : "";
  const label =
    [city || county, state?.name].filter(Boolean).join(", ") || "Nationwide";
  const level = param("level"),
    term = param("q"),
    name = param("name"),
    order = param("sort");
  const page = Math.max(
    1,
    Math.min(100000, Math.floor(Number(param("page")) || 1)),
  );
  const scope: Record<string, string> = { state: code || "all", city };
  if (county) scope.county = county;
  function url(path: string, values: Record<string, string> = {}) {
    const params = new URLSearchParams(
      Object.entries(values).filter(([, v]) => v),
    );
    return (
      (path ? "/paths/browse/" + path : "/") + (params.size ? "?" + params : "")
    );
  }

  const placeFilter = { state: code, city, county };
  const areaLink = url("", scope);
  const local = people.filter((p) => inBrowseArea(p, placeFilter));
  const allowed = local.filter((p) => !level || p.level === level);
  const browsing = home;
  const chosen = browsing
    ? allowed.find((p) => p.slug === param("person"))
    : undefined;
  const eligible = new Set(allowed.map((p) => p.id));
  const pool = questions.filter((q) => eligible.has(q.person.id));
  const topics = issueList(pool);
  const matched = home && term ? findPeople(allowed, term) : [];
  const ids = new Set(matched.map((p) => p.id));
  const hits = pool.filter(
    (q) =>
      (!issue || issueMatches(q.body, issue)) &&
      (!term || ids.has(q.person.id) || issueMatches(q.body, term)),
  );
  function issueUrl(issue: string) {
    return url("", { ...scope, level, issue });
  }
  const byId = Map.groupBy(questions, (q) => q.person.id);
  const list = allowed
    .filter((p) =>
      [p.full_name, where(p), p.code]
        .join(" ")
        .toLowerCase()
        .includes(name.toLowerCase()),
    )
    .sort((a, b) => a.full_name.localeCompare(b.full_name));
  const ranking = [...new Set(hits.map((q) => q.person))];
  function recipient(p: Person) {
    return { id: p.id, slug: p.slug, name: p.full_name, office: where(p) };
  }
  function promptAsk(style = "text") {
    return (
      <div className={style === "cta" ? "headerAsk" : "promptAsk"}>
        <Ask
          nationalOnly={!code}
          style={style}
          initial={
            official
              ? recipient(official)
              : chosen
                ? recipient(chosen)
                : undefined
          }
          suggestions={(ranking.length ? ranking : list)
            .slice(0, 5)
            .map(recipient)}
        />
      </div>
    );
  }
  function askButton(p: Person, label: string, style = "text") {
    return (
      <Ask
        nationalOnly={!code}
        initial={recipient(p)}
        label={label}
        style={style}
      />
    );
  }
  function personLink(p: Person) {
    return url("official/" + p.slug, scope);
  }
  function identity(p: Person) {
    return (
      <a className="who" href={personLink(p)}>
        {portrait(p, responseSummary(byId.get(p.id) ?? [], available))}
        <span>
          <strong>{p.full_name}</strong>
          <small>{where(p)}</small>
        </span>
      </a>
    );
  }
  function rate(p: Person) {
    const qualifying = (byId.get(p.id) || []).filter(
      (q) => q.net_upvotes >= 10,
    );
    const value = calculateResponseRate(
      qualifying.filter((q) => q.responses?.length).length,
      qualifying.length,
    );
    return (
      <div className="rate">
        <b>
          Response rate ·{" "}
          {!available
            ? "Unavailable"
            : value === null
              ? "No qualifying questions"
              : value.toFixed(1) + "%"}
        </b>
        <small>All weeks · Questions with 10+ net votes</small>
      </div>
    );
  }
  function question(q: Question, detail = false, match = term) {
    const p = q.person,
      href = url("question/" + q.id, { ...scope, q: match });
    const weekLabel = answeredWeek(q);
    return (
      <article className="entry" key={q.id}>
        {(!profilePerson || weekLabel) && (
          <div className="row">
            {profilePerson ? null : browsing ? (
              <div className="followIdentity">
                {identity(p)}
                <FollowPoliticianButton person={p} />
              </div>
            ) : (
              identity(p)
            )}
            {weekLabel && <span className="stamp">Week of {weekLabel}</span>}
          </div>
        )}
        {q.source === "x" && <small>From X</small>}
        <h3>
          <a href={href}>{q.body}</a>
        </h3>
        <div className="actions">
          <Vote
            twoWay
            closed={q.week_number !== week}
            showClosedLabel={false}
            id={q.id}
            total={q.net_upvotes}
            week={week}
            href={href}
          />
          <a
            href={
              q.responses?.length && !detail
                ? "#response-" + q.id
                : href + "#response"
            }
            className="status"
          >
            {!q.responses
              ? "Response status unavailable"
              : q.responses.length
                ? "Read official response"
                : "No official response recorded"}
          </a>
          {askButton(p, "Ask " + p.full_name.split(" ").at(-1))}
        </div>
        {(detail || !!q.responses?.length) && (
          <section
            className="inlineReply"
            id={
              section === "question" && detail ? "response" : "response-" + q.id
            }
          >
            <h2>Response record</h2>
            {!q.responses
              ? "Response status unavailable"
              : !q.responses.length
                ? "No official response recorded"
                : q.responses.map((a) => (
                    <div key={a.id}>
                      <b>
                        {a.answer_type === "direct"
                          ? p.full_name
                          : p.full_name + "’s office"}{" "}
                        · {a.created_at.slice(0, 10)}
                      </b>
                      {a.is_disputed && <p>Disputed · Under review</p>}
                      <p>{a.body}</p>
                      <AnswerMediaDisplay
                        media={a.answer_media.flatMap((m) => {
                          const link = safeAnswerMediaUrl(m.public_url);
                          return link &&
                            (m.media_type === "image" ||
                              m.media_type === "audio" ||
                              m.media_type === "video")
                            ? [
                                {
                                  ...m,
                                  media_type: m.media_type,
                                  public_url: link,
                                },
                              ]
                            : [];
                        })}
                      />
                      {a.answer_corrections.map((c) => (
                        <p key={c.id}>
                          Correction · {c.created_at.slice(0, 10)}
                          <br />
                          {c.body}
                        </p>
                      ))}
                    </div>
                  ))}
          </section>
        )}
      </article>
    );
  }
  function content() {
    if ((section === "question" && !selected) || (key && !official))
      return (
        <>
          <h1>Record unavailable</h1>
          <Link prefetch={false} className="text" href="/">
            Browse public questions
          </Link>
        </>
      );
    if (selected)
      return (
        <>
          <h1>{term || "Public question"}</h1>
          {question(selected, true)}
          {rate(selected.person)}
          <div className="tabs">
            <a href={personLink(selected.person)}>Politician profile</a>
            {selected.person.code && (
              <a
                href={url("", {
                  state: selected.person.code,
                  city:
                    selected.person.office === "Mayor"
                      ? selected.person.district || ""
                      : "",
                })}
              >
                {selected.person.place} coverage
              </a>
            )}
          </div>
          <h2>More for {selected.person.full_name}</h2>
          {(byId.get(selected.person.id) || [])
            .filter((q) => q !== selected)
            .slice(0, 2)
            .map((q) => question(q))}
          <a className="text" href={personLink(selected.person)}>
            View politician
          </a>
        </>
      );
    if (section === "ask" && official)
      return (
        <>
          <h1>Ask a question</h1>
          {identity(official)}
          <AskQuestionForm
            politicianId={official.id}
            politicianName={official.full_name}
            appearance="face"
          />
          {rate(official)}
        </>
      );
    return null;
  }
  const nav = [
    ["", "Home"],
    ["involvement", "Involvement"],
    ["about", "About"],
  ] as const;
  const current = info ? section : "";
  return (
    <div className="paths concerns issues edition browse">
      <ResponseTip />
      <a href="#content" className="skip">
        Skip to content
      </a>
      <header>
        <div className="wrap">
          <Link prefetch={false} href="/" className="logo">
            whytho<span>?</span>
            <span className="tagline">Ask politicians questions directly.</span>
          </Link>
          <nav>
            {nav.map(([path, title]) => (
              <a
                key={path}
                aria-current={current === path ? "page" : undefined}
                href={url(path, scope)}
              >
                {title}
              </a>
            ))}
          </nav>
          {promptAsk("cta")}
        </div>
      </header>
      <main className="wrap" id="content">
        {!home && !profilePerson && !!official && (
          <div className="crumb">
            <Link prefetch={false} href="/">
              {nav[0][1]}
            </Link>{" "}
            / <a href={areaLink}>{label}</a>
            {term && (
              <>
                {" "}
                / <a href={url("", { ...scope, q: term })}>{term}</a>
              </>
            )}
            {official && (
              <>
                {" "}
                / <a href={personLink(official)}>{official.full_name}</a>
              </>
            )}
          </div>
        )}
        {browsing || profilePerson ? (
          <Browser
            area={placeFilter}
            people={allowed}
            available={available}

            profileMode={!!profilePerson}
            rows={profilePerson ? (byId.get(profilePerson.id) ?? []) : pool}
            selected={profilePerson ?? chosen}
            issue={issue}
            term={term}
            sort={
              profilePerson && order === "politicians"
                ? ""
                : ["topic", "politicians"].includes(order)
                  ? order
                  : ""
            }
            page={page}
            week={week}
            label={label}
            saved={saved}
            render={(q) => question(q)}
            matched={matched}
          />
        ) : info ? (
          <Info
            about={section === "about"}
            home={url("", scope)}
            involvement={url("involvement", scope)}
          />
        ) : (
          <div className="gridPath">
            <div className="primaryColumn">{content()}</div>
            <aside className="rail">
              <section className="areaBlock">
                <h2>My area</h2>
                <AreaPicker
                  current={placeFilter}
                  saved={saved}
                  destination={url("", { ...scope, issue, q: term, name })}
                />
              </section>
              <IssueMenu
                all={issueUrl("")}
                selected={issueLabel(issue)}
                items={topics.map((t) => ({
                  label: issueLabel(t),
                  href: issueUrl(t),
                }))}
              />
            </aside>
          </div>
        )}
      </main>
      <footer className="wrap">
        <b>Voting resets Mondays · Eastern time</b>
        <a href={url("", { state: "all" })}>Nationwide</a>
        <Link prefetch={false} href="/account">
          Account
        </Link>
        <Link prefetch={false} href="/privacy">
          Privacy
        </Link>
        <Link prefetch={false} href="/terms">
          Terms
        </Link>
      </footer>
    </div>
  );
}
