"use client";
import { useEffect, useRef, useState } from "react";
import { responseFrame } from "./frame";
import Link from "next/link";
import { Portrait } from "../actions";
import { findFaces } from "./find";

import type { Area } from "../_issues/geography";

type Page = Awaited<ReturnType<typeof findFaces>>;
export function Faces({
  collapsed,
  initial,
  area,
  selected,
  href,
  issue,
}: {
  collapsed: boolean;
  initial: Page;
  area: Area;
  selected: string;
  href: string;
  issue: string;
}) {
  const [text, type] = useState("");
  const [page, show] = useState(initial);
  const [busy, wait] = useState(false);
  const [failed, fail] = useState(false);
  const [offset, jump] = useState(0);
  const query = text.trim();
  const track = useRef<HTMLDivElement>(null);
  const tail = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    fail(false);
    if (!offset) track.current?.scrollTo(0, 0);
    if (!query && !offset) {
      show(initial);
      wait(false);
      return;
    }
    let active = true;
    wait(true);
    const timer = setTimeout(
      () =>
        findFaces(area, query, offset, issue, selected)
          .then((result) => {
            if (active)
              show((old) =>
                offset
                  ? {
                      ...result,
                      items: [...old.items.slice(0, offset), ...result.items],
                    }
                  : result,
              );
          })
          .catch(() => {
            if (active) fail(true);
          })
          .finally(() => {
            if (active) wait(false);
          }),
      offset ? 0 : 180,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, offset, area, initial, issue, selected]);
  useEffect(() => {
    if (!page.more || busy || failed || !tail.current || !track.current) return;
    const observer = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) jump(page.items.length);
      },
      { root: track.current, rootMargin: "0px 300px" },
    );
    observer.observe(tail.current);
    return () => observer.disconnect();
  }, [busy, failed, page]);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    function wheel(e: WheelEvent) {
      if (!el || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      if (
        (e.deltaY > 0 &&
          el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) ||
        (e.deltaY < 0 && el.scrollLeft <= 0)
      )
        return;
      e.preventDefault();
      el.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 18 : 1);
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  return (
    <section className="facePicker">
      <div className="filterTitle">
        <h2>Politicians</h2>
      </div>
      <input
        type="search"
        aria-label="Find a politician"
        placeholder="Name or office"
        maxLength={100}
        value={text}
        onChange={(e) => {
          type(e.target.value);
          jump(0);
        }}
      />
      {collapsed ? (
        query && (
          <div className="nameMatches" aria-live="polite">
            {busy
              ? "Searching…"
              : failed
                ? "Search unavailable. Try again."
                : page.items.length
                  ? page.items.map((p) => (
                      <Link
                        key={p.slug}
                        scroll={false}
                        prefetch={false}
                        href={href + "&person=" + encodeURIComponent(p.slug)}
                      >
                        {p.name} · {p.office}
                      </Link>
                    ))
                  : "No politicians found in this area."}
          </div>
        )
      ) : (
        <div
          ref={track}
          className="faces"
          role="group"
          aria-label="Politician portraits"
          aria-busy={busy}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
            const item = e.target as HTMLElement;
            const next =
              e.key === "ArrowLeft"
                ? item.previousElementSibling
                : item.nextElementSibling;
            if (next instanceof HTMLAnchorElement) {
              e.preventDefault();
              next.focus();
            }
          }}
        >
          {(!failed || offset > 0) &&
            page.items.map((p) => (
              <Link
                key={p.slug}
                href={
                  href +
                  (p.slug === selected
                    ? ""
                    : "&person=" + encodeURIComponent(p.slug))
                }
                prefetch={false}
                scroll={false}
                aria-current={selected === p.slug ? "true" : undefined}
              >
                <span className="face" {...responseFrame(p.summary)}>
                  {p.photo?.startsWith("https://") ? (
                    <Portrait src={p.photo} initials={p.name[0] ?? ""} />
                  ) : (
                    p.name[0]
                  )}
                </span>
                <b>{p.name}</b>
                <span
                  className="officeLabel"
                  title={[p.office, p.location].filter(Boolean).join(" · ")}
                >
                  {p.office}
                  {p.location && " · " + p.location}
                </span>
              </Link>
            ))}
          {failed ? (
            <p>Search unavailable. Try again.</p>
          ) : !page.items.length && !busy ? (
            <p>No politicians found in this area.</p>
          ) : (
            <span ref={tail} aria-hidden="true" />
          )}
        </div>
      )}
    </section>
  );
}
