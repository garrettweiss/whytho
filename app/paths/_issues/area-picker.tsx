"use client";
import { useRouter } from "next/navigation";
import { useTransition, useState, useRef, useId, useEffect } from "react";
import { STATES } from "@/lib/search/states";
import type { Area, PlaceKind } from "./geography";
const national = { state: "all", city: "", county: "", label: "National" };
type Choice = typeof national;
type Geo = typeof import("./geography");
export function AreaPicker({
  current,
  saved,
  destination,
}: {
  current: Area;
  saved: string;
  destination: string;
}) {
  const router = useRouter();
  const [homeState = "", homeCity = "", homeCounty = ""] = saved.split("|");
  const home = STATES.find((s) => s.code === homeState);
  const homeLabel = homeCity || homeCounty || home?.name;

  const [pending, start] = useTransition();
  const field = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<PlaceKind>();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [open, toggle] = useState(false);
  const [term, change] = useState("");
  const [geo, load] = useState<Geo>();
  const [error, fail] = useState(false);
  const [index, move] = useState(0);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const { state, city, county } = current;
  const selected = city
    ? "City"
    : county
      ? "County"
      : state
        ? "State"
        : "National";
  const selection = [city || county, state].filter(Boolean).join(", ");
  const place =
    city || county
      ? selection
      : STATES.find((s) => s.code === state)?.name || "";
  const value = [state, city, county].join("|").replace(/\|$/, "");
  const activeKind = kind ?? (selected === "National" ? undefined : selected);
  const choices: Choice[] =
    geo && open ? geo.searchPlaces(term, state, activeKind) : [];
  useEffect(() => {
    if (kind) field.current?.focus();
  }, [kind]);
  function show() {
    if (!geo) {
      fail(false);
      import("./geography").then((m) => load(m)).catch(() => fail(true));
    }
    toggle(true);
  }
  function close() {
    setKind(undefined);
    toggle(false);
    move(0);
    change("");
  }
  function saveHome(value: string) {
    document.cookie =
      "why-browse-area=" +
      encodeURIComponent(value) +
      "; Path=/; SameSite=Lax; Max-Age=31536000";
    start(() => router.refresh());
  }
  function choose(item: Choice) {
    const url = new URL(destination, window.location.origin);
    for (const k of ["state", "city", "county"] as const) {
      if (item[k]) url.searchParams.set(k, item[k]);
      else url.searchParams.delete(k);
    }
    url.searchParams.delete("person");
    close();
    start(() => router.push(url.pathname + url.search, { scroll: false }));
  }
  useEffect(() => {
    if (open)
      root.current
        ?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [index, open]);
  return (
    <div
      className="geo"
      aria-busy={pending}
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <div className="areaKinds" role="group" aria-label="Area type">
        {(["National", "State", "City", "County"] as const).map((option) => (
          <button
            type="button"
            key={option}
            disabled={!ready || pending}
            aria-pressed={(kind ?? selected) === option}
            onClick={() => {
              if (option === "National") {
                close();
                if (state) choose(national);
                return;
              }
              change("");
              move(0);
              setKind(option);
              show();
            }}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="areaField" hidden={!kind && !state}>
        <input
          ref={field}
          disabled={!ready || pending}
          type="text"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-label={activeKind ?? "Place"}
          aria-expanded={open}
          aria-controls={id}
          aria-activedescendant={
            open && choices[index] ? id + index : undefined
          }
          placeholder={
            activeKind
              ? "Search by " + activeKind.toLowerCase()
              : "Search state, city or county"
          }
          value={open ? term : place}
          onFocus={show}
          onClick={show}
          onChange={(e) => {
            change(e.target.value);
            move(0);
            show();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              close();
              return;
            }
            if (e.key === "Enter" && open && choices[index]) {
              e.preventDefault();
              choose(choices[index]!);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show();
              move((i) =>
                Math.max(
                  0,
                  Math.min(
                    choices.length - 1,
                    i + (e.key === "ArrowDown" ? 1 : -1),
                  ),
                ),
              );
            }
          }}
        />
        {open && (
          <div className="geoResults" id={id} role="listbox">
            {choices.map((item, i) => (
              <button
                type="button"
                role="option"
                key={i}
                id={id + i}
                tabIndex={-1}
                aria-selected={index === i}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(item)}
              >
                <b>
                  {item.label}
                  {", " + item.state}
                </b>
                <small>
                  {item.city ? item.county : item.county ? "County" : "State"}
                </small>
              </button>
            ))}
            {!choices.length && (
              <p role="status">
                {error
                  ? "Places unavailable. Try again."
                  : geo
                    ? "No places found. Try adding a state."
                    : "Loading places…"}
              </p>
            )}
          </div>
        )}
      </div>
      {(place || home) && (
        <div className="geoMeta">
          {place &&
            (homeState === state &&
            homeCity === city &&
            homeCounty === county ? (
              <>
                <span className="savedLabel">Saved as my area</span>
                <button
                  type="button"
                  className="primary"
                  onClick={() => saveHome("none")}
                >
                  Remove
                </button>
              </>
            ) : (
              <button
                type="button"
                className="primary"
                onClick={() => saveHome(value)}
              >
                Set as my area
              </button>
            ))}
          {home &&
            (homeState !== state ||
              homeCity !== city ||
              homeCounty !== county) && (
              <button
                type="button"
                className="primary backHome"
                onClick={() =>
                  choose({
                    state: homeState,
                    city: homeCity,
                    county: homeCounty,
                    label: homeLabel || "",
                  })
                }
              >
                Back to {homeLabel}
              </button>
            )}
        </div>
      )}{" "}
    </div>
  );
}
