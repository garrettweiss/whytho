"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParticipation } from "@/components/auth/participation-provider";
import type { HomeQuestion } from "@/lib/home/types";
import type { DirectoryPerson } from "@/lib/directory/types";
import { usePoliticianSearch } from "@/lib/search/use-politician-search";
import { stateByCode } from "@/lib/search/states";
import { createClient } from "@/lib/supabase/client";
import { HomeFollowing } from "./home-following";
import { HomeQuestionResponse } from "./home-question-response";
import styles from "./home.module.css";

const inlineQuestionCount = 3;
const officeTitles: Record<string, string> = { "U.S. Senator": "Senator", "U.S. Representative": "Representative", Governor: "Governor", Mayor: "Mayor" };
type Vote = -1 | 0 | 1;
type VoteState = { value: Vote; delta: number; pending?: boolean; error?: string };
type VoteLookup = { scope: string; state: "ready" | "error"; votes: Record<string, VoteState> };

export function HomeQuestions({ questions, suggestedRecipients, unavailable }: {
  questions: HomeQuestion[];
  suggestedRecipients: Pick<DirectoryPerson, "slug" | "full_name" | "office" | "state">[];
  unavailable: boolean;
}) {
  const [featured, ...trending] = questions;
  const [askOpen, setAskOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [railEnds, setRailEnds] = useState({ start: true, end: true });
  const rail = useRef<HTMLUListElement>(null);
  const askDialog = useRef<HTMLDialogElement>(null);
  const { user, isLoading, status, requireConfirmation } = useParticipation();
  const accountId = user?.is_anonymous ? undefined : user?.id;
  const week = featured?.weekNumber;
  const ids = questions.map(question => question.id).join(",");
  const scope = `${accountId ?? ""}:${week ?? ""}:${ids}`;
  const [lookup, setLookup] = useState<VoteLookup>();
  const [retry, setRetry] = useState(0);
  const lockedVotes = useRef(new Set<string>());

  useEffect(() => {
    if (!accountId || !week || !ids) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8_000);
    let active = true;
    async function loadVotes() {
      try {
        const { data, error } = await createClient().from("votes").select("question_id,value")
          .eq("user_id", accountId!).eq("week_number", week!)
          .in("question_id", ids.split(",")).abortSignal(controller.signal);
        if (error) throw error;
        if (active) setLookup({
          scope, state: "ready",
          votes: Object.fromEntries((data ?? []).map(row => [row.question_id, { value: row.value === 1 ? 1 : row.value === -1 ? -1 : 0, delta: 0 }])),
        });
      } catch {
        if (active) setLookup({ scope, state: "error", votes: {} });
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void loadVotes();
    return () => { active = false; controller.abort(); window.clearTimeout(timeout); };
  }, [accountId, week, ids, scope, retry]);

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    function update() {
      if (!element) return;
      setRailEnds({ start: element.scrollLeft <= 2, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2 });
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); element.removeEventListener("scroll", update); };
  }, [ids]);

  const currentVotes = lookup?.scope === scope ? lookup : undefined;

  async function vote(question: HomeQuestion) {
    const lock = `${scope}:${question.id}`;
    if (!accountId || currentVotes?.state !== "ready" || lockedVotes.current.has(lock)) return;
    const previous = currentVotes.votes[question.id] ?? { value: 0, delta: 0 };
    const next: Vote = previous.value === 1 ? 0 : 1;
    function update(nextState: VoteState) {
      setLookup(existing => existing?.scope === scope
        ? { ...existing, votes: { ...existing.votes, [question.id]: nextState } }
        : existing);
    }
    if (status === "required") {
      update({ ...previous, error: "Confirm your age and accept the Terms above before voting." });
      return;
    }
    lockedVotes.current.add(lock);
    const delta = previous.delta + next - previous.value;
    update({ value: next, delta, pending: true });
    try {
      const response = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: question.id, week_number: question.weekNumber, value: next || null }),
      });
      if (response.ok) {
        update({ value: next, delta });
      } else {
        if (response.status === 403) requireConfirmation();
        const error = response.status === 403 ? "Confirm your age and accept the Terms above before voting."
          : response.status === 401 ? "Sign in to vote."
          : response.status === 409 ? "This vote could not be saved. Refresh and try again."
          : response.status === 429 ? "Too many votes. Try again in a few minutes."
          : "Your vote was not saved. Please try again.";
        update({ ...previous, error });
      }
    } catch {
      update({ ...previous, error: "We couldn’t confirm your vote. Refresh before trying again." });
    } finally {
      lockedVotes.current.delete(lock);
    }
  }

  function voteControl(question: HomeQuestion) {
    const state = currentVotes?.votes[question.id];
    const count = question.netUpvotes + (state?.delta ?? 0);
    const content = <><ArrowUp size={15} aria-hidden="true" /><span>{count.toLocaleString("en-US")}</span></>;
    if (!accountId && !isLoading) {
      return <Link className={styles.homeVote} href={`/sign-in?redirect=${encodeURIComponent(question.href)}`} prefetch={false}
        aria-label={`Sign in to upvote: ${question.body}. ${count} net votes.`}>{content}</Link>;
    }
    return <button type="button" className={styles.homeVote} onClick={() => void vote(question)}
      aria-label={`Upvote: ${question.body}. ${count} net votes.`} aria-pressed={state?.value === 1}
      aria-busy={state?.pending || undefined} disabled={currentVotes?.state !== "ready" || state?.pending}>{content}</button>;
  }

  function card(question: HomeQuestion, featuredCard: boolean) {
    const Heading = featuredCard ? "h2" : "h3";
    const state = stateByCode(question.politician.state ?? "")?.name ?? question.politician.state;
    const office = question.politician.office ? officeTitles[question.politician.office] : undefined;
    const recipient = <p className={styles.homeRecipient}>
      <Link href={`/${question.politician.slug}`} prefetch={false}>{[office, question.politician.name].filter(Boolean).join(" ")}</Link>
      {featuredCard && state && <span>{state}</span>}
    </p>;
    const title = <Heading className={styles.homeQuestionTitle}><Link href={question.href} prefetch={false}>{question.body}</Link></Heading>;
    return <article className={styles.homeQuestion}>
      <div className={styles.homeQuestionCopy}>
        {featuredCard ? <>{title}{recipient}</> : <>{recipient}{title}</>}
        {question.topic && <span className={styles.homeTopic}>{question.topic}</span>}
      </div>
      {voteControl(question)}
      {currentVotes?.votes[question.id]?.error && <p className={styles.homeVoteError} role="status">{currentVotes.votes[question.id]!.error}</p>}
    </article>;
  }

  function moveRail(direction: number) {
    const element = rail.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * .8 });
  }

  return <>
    <div className={styles.homeTop} data-answered={Boolean(featured?.response)}>
      <section className={styles.featuredQuestion} aria-labelledby="home-title">
        <h1 id="home-title" tabIndex={-1}>Question of the Week</h1>
        {featured ? card(featured, true) : <p className={styles.featureEmpty}>{unavailable ? "Questions are temporarily unavailable." : "Be the first to ask a question this week."}</p>}
        {featured && <HomeQuestionResponse response={featured.response} politicianName={featured.politician.name} />}
      </section>
      <aside className={styles.homeAsk} aria-labelledby="home-ask-title">
        <h2 id="home-ask-title">What would you ask?</h2>
        <p>Pick a politician and ask what you’d like them to answer.</p>
        <button type="button" className={styles.homePrimaryAction} onClick={() => {
          setAskOpen(true);
          askDialog.current?.showModal();
        }}>Ask a question <ArrowUpRight size={17} aria-hidden="true" /></button>
        <dialog ref={askDialog} className={styles.homeDialog} aria-labelledby="ask-picker-title" onClose={() => setAskOpen(false)}>
          <div className={styles.homeSectionHead}>
            <h2 id="ask-picker-title">Who would you like to ask?</h2>
            <button type="button" className={styles.homeTextAction} onClick={() => askDialog.current?.close()}>Close</button>
          </div>
          {askOpen && <AskRecipientPicker initialPeople={suggestedRecipients} />}
        </dialog>
      </aside>
      <HomeFollowing />
    </div>
    {currentVotes?.state === "error" && <p className={styles.homeVoteError} role="status">Your votes couldn’t be loaded. <button type="button" className={styles.homeTextAction} onClick={() => { setLookup(undefined); setRetry(value => value + 1); }}>Try again</button></p>}
    {trending.length > 0 && <section className={styles.homeTrending} aria-labelledby="home-trending-title">
      <div className={styles.homeSectionHead}>
        <h2 id="home-trending-title">Also trending</h2>
        <div className={styles.homeRailControls}>
          <button type="button" disabled={railEnds.start} aria-label="Previous trending questions" onClick={() => moveRail(-1)}><ArrowLeft size={17} aria-hidden="true" /></button>
          <button type="button" disabled={railEnds.end} aria-label="Next trending questions" onClick={() => moveRail(1)}><ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
      <ul ref={rail} id="home-trending-questions" data-expanded={expanded} className={styles.homeQuestionRail}>
        {trending.slice(0, inlineQuestionCount).map(question => <li key={question.id}>{card(question, false)}</li>)}
        {trending.length > inlineQuestionCount && <li className={styles.homeMoreQuestions}>
          <button type="button" className={styles.homeTextAction} aria-expanded={expanded} aria-controls="home-trending-questions"
            onClick={() => setExpanded(value => !value)}>{expanded ? "Show fewer questions" : "Show more questions"}</button>
        </li>}
        {trending.slice(inlineQuestionCount).map(question => <li key={question.id} className={styles.homeAdditionalQuestion}>{card(question, false)}</li>)}
      </ul>
    </section>}
  </>;
}

function AskRecipientPicker({ initialPeople }: { initialPeople: Pick<DirectoryPerson, "slug" | "full_name" | "office" | "state">[] }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { ready, search } = usePoliticianSearch();
  useEffect(() => { input.current?.focus(); }, []);
  const searching = query.trim().length >= 2;
  const people = searching ? search(query, 8) : initialPeople.map(person => ({
    n: person.full_name, s: person.slug, o: person.office, st: person.state,
  }));
  return <div className={styles.askPicker}>
    <label htmlFor="home-ask-search">Find a politician by name</label>
    <input id="home-ask-search" ref={input} type="search" maxLength={100} value={query} onChange={event => setQuery(event.target.value)} />
    {searching && !ready ? <p role="status">Loading politicians…</p>
      : people.length > 0 ? <ul className={styles.followManage}>
        {people.map(person => <li key={person.s}><Link className={styles.followProfile} href={`/${person.s}#ask-question`} prefetch={false}>
          <strong>{person.n}</strong><span>{[person.o, stateByCode(person.st ?? "")?.name ?? person.st].filter(Boolean).join(" · ")}</span>
        </Link></li>)}
      </ul> : <p role="status">No matching politicians.</p>}
  </div>;
}
