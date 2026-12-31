"use client";

import { useEffect, useId, useRef } from "react";

export function ResponseTip() {
  const tip = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const box = tip.current!;
    const root = box.parentElement!;
    let current: HTMLElement | null = null;
    let owner: HTMLElement | null = null;
    let touch: HTMLElement | null = null;
    const frame = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-response]")
        : null;
    function close() {
      owner?.removeAttribute("aria-describedby");
      current = owner = null;
      box.hidden = true;
    }
    function show(el: HTMLElement) {
      close();
      current = el;
      owner = el.closest("a") ?? el;
      owner.setAttribute("aria-describedby", id);
      box.children[0]!.textContent = el.dataset.range ?? "";
      box.children[1]!.textContent = el.dataset.record ?? "";
      box.hidden = false;
      const r = el.getBoundingClientRect();
      const left = Math.max(
        10,
        Math.min(
          innerWidth - box.offsetWidth - 10,
          r.left + (r.width - box.offsetWidth) / 2,
        ),
      );
      const above = r.top - box.offsetHeight - 10;
      const top =
        above >= 8
          ? above
          : Math.min(innerHeight - box.offsetHeight - 8, r.bottom + 10);
      box.style.left = left + "px";
      box.style.top = top + "px";
    }
    function hover(e: PointerEvent) {
      const el = frame(e.target);
      if (e.pointerType === "mouse" && el && current !== el) show(el);
    }
    function leave(e: PointerEvent) {
      if (
        e.pointerType === "mouse" &&
        current &&
        frame(e.target) === current &&
        frame(e.relatedTarget) !== current
      )
        close();
    }
    function down(e: PointerEvent) {
      touch = e.pointerType === "mouse" ? null : frame(e.target);
      if (frame(e.target) !== current) close();
    }
    function click(e: MouseEvent) {
      const el = frame(e.target);
      const tapped = el && touch === el;
      touch = null;
      if (tapped && current !== el) {
        e.preventDefault();
        e.stopPropagation();
        show(el);
      } else close();
    }
    function focus(e: FocusEvent) {
      if (
        touch ||
        !(e.target instanceof HTMLElement) ||
        !e.target.matches(":focus-visible")
      )
        return;
      const el =
        frame(e.target) ??
        e.target.querySelector<HTMLElement>("[data-response]");
      if (el) show(el);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    const events = new AbortController();
    const signal = events.signal;
    root.addEventListener("pointerover", hover, { signal });
    root.addEventListener("pointerout", leave, { signal });
    root.addEventListener("focusin", focus, { signal });
    root.addEventListener("focusout", close, { signal });
    document.addEventListener("pointerdown", down, { signal, capture: true });
    root.addEventListener("click", click, { signal, capture: true });
    window.addEventListener("keydown", escape, { signal });
    window.addEventListener("scroll", close, { signal, capture: true });
    window.addEventListener("resize", close, { signal });
    return () => {
      events.abort();
      close();
    };
  }, [id]);
  return (
    <div ref={tip} id={id} role="tooltip" className="responseTip" hidden>
      <strong />
      <span />
    </div>
  );
}
