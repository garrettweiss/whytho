"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { stateByCode } from "@/lib/search/states";
import styles from "./home.module.css";

type FollowedPolitician = {
  id: string;
  slug: string;
  full_name: string;
  office: string | null;
  state: string | null;
};

const storageKey = "whytho-followed-politicians";
const FollowingContext = createContext<{
  people: FollowedPolitician[];
  ready: boolean;
  toggle: (person: FollowedPolitician) => void;
} | null>(null);

function readFollowing(value: string | null): FollowedPolitician[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is FollowedPolitician =>
      entry && typeof entry.id === "string" && typeof entry.slug === "string" &&
      /^[a-z0-9-]+$/i.test(entry.slug) && typeof entry.full_name === "string" &&
      (entry.office === null || typeof entry.office === "string") &&
      (entry.state === null || typeof entry.state === "string"));
  } catch {
    return [];
  }
}

export function HomeFollowingProvider({ children }: { children: ReactNode }) {
  const [people, setPeople] = useState<FollowedPolitician[]>([]);
  const [ready, setReady] = useState(false);
  const current = useRef<FollowedPolitician[]>([]);
  const storageAvailable = useRef(true);

  useEffect(() => {
    function update(value: string | null) {
      current.current = readFollowing(value);
      setPeople(current.current);
    }
    try { update(localStorage.getItem(storageKey)); }
    catch { storageAvailable.current = false; }
    setReady(true);
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) update(event.newValue);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function toggle(person: FollowedPolitician) {
    let previous = current.current;
    if (storageAvailable.current) {
      try { previous = readFollowing(localStorage.getItem(storageKey)); }
      catch { storageAvailable.current = false; }
    }
    const next = previous.some(entry => entry.id === person.id)
      ? previous.filter(entry => entry.id !== person.id)
      : [...previous, { id: person.id, slug: person.slug, full_name: person.full_name, office: person.office, state: person.state }];
    current.current = next;
    setPeople(next);
    if (storageAvailable.current) {
      try { localStorage.setItem(storageKey, JSON.stringify(next)); }
      catch { storageAvailable.current = false; }
    }
  }

  return <FollowingContext.Provider value={{ people, ready, toggle }}>{children}</FollowingContext.Provider>;
}

export function FollowPoliticianButton({ person }: { person: FollowedPolitician }) {
  const following = useContext(FollowingContext);
  if (!following) return null;
  const selected = following.people.some(entry => entry.id === person.id);
  return <button type="button" className={styles.followStar} disabled={!following.ready}
    aria-label={`Follow ${person.full_name}`} aria-pressed={selected}
    data-tooltip={selected ? "Following" : "Follow"}
    onClick={() => following.toggle(person)}>
    <Star size={20} fill={selected ? "currentColor" : "none"} aria-hidden="true" />
  </button>;
}

export function HomeFollowing() {
  const following = useContext(FollowingContext);
  const dialog = useRef<HTMLDialogElement>(null);
  const people = following?.people ?? [];
  return <section id="following" className={styles.followPanel} aria-labelledby="following-title">
    <div className={styles.homeSectionHead}>
      <h2 id="following-title"><Star size={18} fill="currentColor" aria-hidden="true" /> Following</h2>
      {people.length > 0
        ? <button type="button" className={styles.homeTextAction} onClick={() => dialog.current?.showModal()}>View all</button>
        : <a className={styles.homeTextAction} href="#find-politician">Find politicians</a>}
    </div>
    {people.length > 0 ? <ul className={styles.followRail} aria-label="Followed politicians">
      {people.map(person => <li key={person.id}><FollowedProfile person={person} /></li>)}
    </ul> : following?.ready && <p className={styles.followEmpty}>Star a politician to keep their profile here.</p>}
    <dialog ref={dialog} className={styles.homeDialog} aria-labelledby="following-dialog-title">
      <div className={styles.homeSectionHead}>
        <h2 id="following-dialog-title">Following</h2>
        <button type="button" className={styles.homeTextAction} onClick={() => dialog.current?.close()}>Close</button>
      </div>
      {people.length > 0 ? <ul className={styles.followManage}>
        {people.map(person => <li key={person.id}><FollowedProfile person={person} /><FollowPoliticianButton person={person} /></li>)}
      </ul> : <p className={styles.followEmpty}>Star a politician to keep their profile here.</p>}
      <a className={styles.homeTextAction} href="#find-politician" onClick={() => dialog.current?.close()}>Find politicians</a>
    </dialog>
  </section>;
}

function FollowedProfile({ person }: { person: FollowedPolitician }) {
  const state = stateByCode(person.state ?? "")?.name ?? person.state;
  return <Link href={`/${person.slug}`} prefetch={false} className={styles.followProfile}>
    <strong>{person.full_name}</strong>
    <span>{[person.office, state].filter(Boolean).join(" · ") || "Public official"}</span>
  </Link>;
}

export function useFollowedPoliticians() {
  return useContext(FollowingContext)?.people ?? [];
}
