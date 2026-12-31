"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { priorities } from "./topics";

export function IssueMenu({
  items,
  all,
  selected,
}: {
  items: { label: string; href: string }[];
  all: string;
  selected: string;
}) {
  const router = useRouter();
  const extra = items.slice(priorities.length);
  const link = ({ label, href }: (typeof items)[number]) => (
    <Link
      scroll={false}
      prefetch={false}
      href={selected === label ? all : href}
      key={label}
      aria-current={selected === label ? "page" : undefined}
    >
      {label}
    </Link>
  );
  return (
    <section className="issueBlock">
      <h2>Issues</h2>
      <div className="issueLinks">
        {items.slice(0, priorities.length).map(link)}
        {extra.length > 0 && (
          <details open={extra.some((i) => i.label === selected)}>
            <summary>
              <span>Show more</span>
              <span>Show less</span>
            </summary>
            {extra.map(link)}
          </details>
        )}
      </div>
      <select
        aria-label="Issues"
        value={items.find((i) => i.label === selected)?.href ?? all}
        onChange={(e) => router.push(e.target.value, { scroll: false })}
      >
        <option value={all}>All issues</option>
        {items.map((i) => (
          <option key={i.label} value={i.href}>
            {i.label}
          </option>
        ))}
      </select>
    </section>
  );
}
