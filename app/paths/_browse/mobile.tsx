"use client";
import { useEffect, useRef } from "react";

// Keep the topic controls and the beginning of the feed together after a
// selection on phones. Area changes stay at the portrait picker.
export function MobileResults({ selection }: { selection: string }) {
  const previous = useRef(selection);
  const target = useRef<HTMLDivElement>(null);
  // A cancelled Next navigation can leave the old feed in place. Retry the
  // same filter URL as a document request only if navigation never committed.
  useEffect(() => {
    const root = target.current?.closest<HTMLElement>(".browseLayout");
    if (!root) return;
    let timer: number | undefined;
    const cancel = () => window.clearTimeout(timer);
    function navigate(event: MouseEvent) {
      cancel();
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (
        !link ||
        !root?.contains(link) ||
        link.target ||
        link.hash ||
        link.origin !== location.origin ||
        link.pathname !== location.pathname ||
        link.search === location.search
      )
        return;
      const from = location.href;
      const to = link.href;
      timer = window.setTimeout(() => {
        if (location.href === from) location.assign(to);
      }, 4000);
    }
    document.addEventListener("click", navigate, true);
    window.addEventListener("popstate", cancel);
    window.addEventListener("pagehide", cancel);
    return () => {
      cancel();
      document.removeEventListener("click", navigate, true);
      window.removeEventListener("popstate", cancel);
      window.removeEventListener("pagehide", cancel);
    };
  }, []);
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
