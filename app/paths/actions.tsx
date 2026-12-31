"use client";
import { ArrowUp, ArrowDown } from "lucide-react";
import { voteChange } from "./_issues/score";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useParticipation } from "@/components/auth/participation-provider";
import { createClient } from "@/lib/supabase/client";

export function Vote({
  id,
  week,
  total,
  href,
  twoWay = false,
  closed = false,
  showClosedLabel = true,
}: {
  id: string;
  week: number;
  total: number;
  twoWay?: boolean;
  closed?: boolean;
  showClosedLabel?: boolean;
  href: string;
}) {
  const { user, isLoading, status, requireConfirmation } = useParticipation();
  const account = user?.is_anonymous ? undefined : user?.id;
  const [value, setValue] = useState<number>();
  const [delta, change] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, report] = useState("");
  useEffect(() => {
    let ignore = false;
    setValue(undefined);
    change(0);
    if (account && !closed)
      void createClient()
        .from("votes")
        .select("value")
        .eq("user_id", account)
        .eq("question_id", id)
        .eq("week_number", week)
        .maybeSingle()
        .then(({ data, error }) => {
          if (ignore) return;
          if (error) report("Couldn’t load your vote. Reload to retry.");
          else setValue(data?.value ?? 0);
        });
    return () => {
      ignore = true;
    };
  }, [account, id, week, closed]);
  async function cast(direction: 1 | -1 = 1) {
    if (closed || busy || value === undefined) return;
    if (status === "required") {
      report("Confirm your age and the terms above to vote.");
      return;
    }
    const { next, delta: diff } = voteChange(value, direction);
    report("");
    setBusy(true);
    setValue(next);
    change(delta + diff);
    try {
      const r = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_id: id,
          week_number: week,
          value: next || null,
        }),
      });
      if (r.status === 403) requireConfirmation();
      if (!r.ok) throw Error();
    } catch {
      setValue(value);
      change(delta);
      report("Vote not saved. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  if (twoWay) {
    function control(direction: 1 | -1) {
      const title = direction === 1 ? "Upvote" : "Downvote";
      const icon =
        direction === 1 ? (
          <ArrowUp aria-hidden size={19} strokeWidth={2.6} />
        ) : (
          <ArrowDown aria-hidden size={19} strokeWidth={2.6} />
        );
      if (!closed && !isLoading && !account)
        return (
          <a
            aria-label={"Sign in to " + title.toLowerCase()}
            title={"Sign in to " + title.toLowerCase()}
            href={"/sign-in?redirect=" + encodeURIComponent(href)}
          >
            {icon}
          </a>
        );
      return (
        <button
          type="button"
          disabled={closed || busy || value === undefined}
          aria-pressed={value === direction}
          aria-label={title}
          title={
            closed
              ? "Voting closed"
              : value === direction
                ? "Undo " + title.toLowerCase()
                : title
          }
          onClick={() => cast(direction)}
        >
          {icon}
        </button>
      );
    }
    return (
      <>
        <div
          className="votePair"
          role="group"
          aria-label={closed ? "Voting closed" : "Vote on this question"}
        >
          {control(1)}
          <output aria-label="Net votes">{total + delta}</output>
          {control(-1)}
          {closed && showClosedLabel && <span>Closed</span>}
        </div>
        {error && <span role="alert">{error}</span>}
      </>
    );
  }
  if (!isLoading && !account)
    return (
      <a
        className="primary"
        href={"/sign-in?redirect=" + encodeURIComponent(href)}
      >
        Vote · {total}
      </a>
    );
  return (
    <>
      <button
        className="primary"
        disabled={busy || value === undefined}
        aria-pressed={value === 1}
        onClick={() => cast()}
      >
        {value === 1 ? "Undo vote" : "Vote"} · {total + delta}
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
export function Portrait({ src, initials }: { src: string; initials: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <>{initials}</>
  ) : (
    <Image
      unoptimized
      width={140}
      height={140}
      alt=""
      src={src}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
