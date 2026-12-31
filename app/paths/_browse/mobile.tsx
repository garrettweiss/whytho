"use client";
import { useEffect, useRef } from "react";

// Keep the topic controls and the beginning of the feed together after a
// selection on phones. Area changes stay at the portrait picker.
export function MobileResults({ selection }: { selection: string }) {
  const previous = useRef(selection);
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (previous.current === selection) return;
    previous.current = selection;
    if (!window.matchMedia("(max-width: 790px)").matches) return;
    const node = target.current;
    if (node && node.getBoundingClientRect().top > window.innerHeight * 0.3)
      node.scrollIntoView({ block: "start" });
  }, [selection]);
  return <div ref={target} className="mobileResults" aria-hidden="true" />;
}
