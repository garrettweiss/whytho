"use client";
import { useState, useRef, useId, useEffect } from "react";
import { AskQuestionForm } from "@/components/questions/ask-question-form";
import { useParticipation } from "@/components/auth/participation-provider";
import { recipients } from "./search";

type Recipient = Awaited<ReturnType<typeof recipients>>[number];
export function Ask({
  nationalOnly = false,
  initial,
  suggestions = [],
  label = "Ask a question",
  style = "primary",
}: {
  nationalOnly?: boolean;
  initial?: Recipient;
  suggestions?: Recipient[];
  label?: string;
  style?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  const [person, select] = useState(initial);
  const [query, search] = useState("");
  const [results, show] = useState<Recipient[] | null>();
  const { user, isLoading } = useParticipation();
  const term = query.trim();
  useEffect(() => {
    if (!open || person || term.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      recipients(term, nationalOnly)
        .then((data) => {
          if (active) show(data);
        })
        .catch(() => {
          if (active) show(null);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term, open, person, nationalOnly]);
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    dialog.current
      ?.querySelector<HTMLElement>(person ? "h2" : "input")
      ?.focus();
  }, [open, person]);
  const choices = term.length >= 2 ? results : suggestions;
  return (
    <>
      <button
        type="button"
        className={style}
        aria-haspopup="dialog"
        onClick={() => {
          select(initial);
          search("");
          show(undefined);
          setOpen(true);
        }}
      >
        {label}
      </button>
      {open && (
        <dialog
          className="askPopup"
          aria-labelledby={title}
          ref={dialog}
          onClose={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) dialog.current?.close();
          }}
        >
          <div className="dialogBody">
            <div className="row">
              <h2 id={title} tabIndex={-1}>
                {person ? "Ask a question" : "Who are you asking?"}
              </h2>
              <button className="text" onClick={() => dialog.current?.close()}>
                Close
              </button>
            </div>
            {person ? (
              <>
                <div className="recipient">
                  <strong>{person.name}</strong>
                  <small>{person.office}</small>
                  <button
                    className="text"
                    onClick={() => {
                      select(undefined);
                      show(undefined);
                    }}
                  >
                    Change official
                  </button>
                </div>
                {isLoading ? (
                  <p role="status">Loading…</p>
                ) : user && !user.is_anonymous ? (
                  <AskQuestionForm
                    key={person.id}
                    politicianId={person.id}
                    politicianName={person.name}
                    appearance="face"
                  />
                ) : (
                  <a
                    className="primary"
                    href={
                      "/sign-in?redirect=" +
                      encodeURIComponent(
                        "/paths/browse/ask/" + person.slug + "#ask-question",
                      )
                    }
                  >
                    Sign in to ask
                  </a>
                )}
              </>
            ) : (
              <>
                <input
                  type="search"
                  maxLength={100}
                  aria-label="Find a politician"
                  placeholder="Name, office, city or district"
                  value={query}
                  onChange={(e) => {
                    if (e.target.value.trim() !== term) show(undefined);
                    search(e.target.value);
                  }}
                />
                <div className="choices" aria-live="polite">
                  {term.length === 1
                    ? "Type at least two characters."
                    : choices === null
                      ? "Search unavailable. Try again."
                      : !choices
                        ? "Searching…"
                        : !choices.length
                          ? term
                            ? "No matches. Try a name or office."
                            : "Search for an official nationwide."
                          : choices.map((p) => (
                              <button key={p.id} onClick={() => select(p)}>
                                <strong>{p.name}</strong>
                                <small>{p.office}</small>
                              </button>
                            ))}
                </div>
              </>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
