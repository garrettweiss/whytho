import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import { STATES } from "@/lib/search/states";
import { isValidIsoWeek } from "@/lib/profile/helpers";
import { EXECUTIVE_OFFICES } from "@/lib/directory/scope";

// Cache public pages separately to keep each entry below Next's data cache limit.
// Personal area preferences and participation never enter this cache.
const size = 800;
async function pages<T>(
  read: (offset: number) => Promise<{ rows: T[]; count: number | null }>,
) {
  const { rows, count } = await read(0);
  if (count === null) throw Error("Missing record count");
  for (let i = size; i < count; i += size * 3) {
    const more = await Promise.all(
      [i, i + size, i + 2 * size].filter((n) => n < count).map(read),
    );
    for (const part of more) rows.push(...part.rows);
  }
  if (rows.length !== count) throw Error("Incomplete records");
  return rows;
}
const peoplePage = unstable_cache(
  async (offset: number) => {
    const { data, error, count } = await createPublicClient()
      .from("politicians")
      .select(
        "id,canonical_politician_id,is_active,is_candidate,slug,full_name,office,district,state,party,photo_url",
        { count: offset ? undefined : "exact" },
      )
      .eq("is_test", false)
      .or("is_active.eq.true,canonical_politician_id.not.is.null")
      .order("id")
      .range(offset, offset + size - 1)
      .abortSignal(AbortSignal.timeout(15000));
    if (error || !data) throw Error("Directory unavailable");
    return { rows: data, count };
  },
  ["paths-people-party"],
  { revalidate: 1800, tags: ["politician-directory", "politician-identity"] },
);
const questionPage = unstable_cache(
  async (week: number, older: boolean, offset: number) => {
    const query = createPublicClient()
      .from("questions")
      .select(
        "id,politician_id,body,week_number,created_at,net_upvotes,is_seeded,source,politicians!inner(is_test)",
        { count: offset ? undefined : "exact" },
      )
      .eq("status", "active")
      .eq("politicians.is_test", false);
    const { data, error, count } = await (
      older ? query.lt("week_number", week) : query.eq("week_number", week)
    )
      .order("id")
      .range(offset, offset + size - 1)
      .abortSignal(AbortSignal.timeout(15000));
    if (error || !data) throw Error("Questions unavailable");
    return { rows: data, count };
  },
  ["paths-questions"],
  { revalidate: 300, tags: ["politician-profile"] },
);
const answerPage = unstable_cache(
  async (offset: number) => {
    const { data, error, count } = await createPublicClient()
      .from("answers")
      .select(
        "id,question_id,politician_id,answer_type,body,is_disputed,created_at,answer_media(id,media_type,public_url,file_name),answer_corrections(id,body,created_at)",
        { count: offset ? undefined : "exact" },
      )
      .eq("is_ai_generated", false)
      .eq("is_draft", false)
      .in("answer_type", ["direct", "team_statement"])
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + size - 1)
      .abortSignal(AbortSignal.timeout(15000));
    if (error || !data) throw Error("Responses unavailable");
    return { rows: data, count };
  },
  ["paths-responses"],
  { revalidate: 300, tags: ["politician-profile"] },
);
const weekNow = unstable_cache(
  async () => {
    const { data } = await createPublicClient().rpc("current_week_number");
    if (!data || !isValidIsoWeek(data)) throw Error("Week unavailable");
    return data;
  },
  ["paths-week"],
  { revalidate: 60 },
);
const stateIndex = new Map(
  STATES.flatMap((s) =>
    [s.name, s.code].map((k) => [k.toLowerCase(), s] as const),
  ),
);
async function load() {
  const week = await weekNow();
  const [raw, current, past, answers] = await Promise.all([
    pages(peoplePage),
    pages((i) => questionPage(week, false, i)),
    pages((i) => questionPage(week, true, i)),
    pages(answerPage).catch(() => null),
  ]);
  const people = raw.flatMap((p) => {
    if (
      !p.is_active ||
      p.canonical_politician_id ||
      !p.office ||
      p.is_candidate
    )
      return [];
    const state = stateIndex.get(p.state?.trim().toLowerCase() || "");
    const federal =
      (EXECUTIVE_OFFICES as readonly string[]).includes(p.office) &&
      (!state ||
        state.code === "DC" ||
        ["President", "Vice President"].includes(p.office));
    const level =
      p.office === "Mayor"
        ? "City"
        : p.office.startsWith("U.S. ") && !federal
          ? "Congress"
          : federal
            ? "Federal executive"
            : ["State Representative", "State Senator", "Senator"].includes(
                  p.office,
                )
              ? "State legislature"
              : "Statewide";
    return [
      {
        ...p,
        office: p.office,
        code: federal ? "" : state?.code || "",
        place: federal
          ? "United States"
          : state?.name || p.state || "Jurisdiction unavailable",
        level,
      },
    ];
  });
  const roots = new Map(people.map((p) => [p.id, p]));
  for (const row of raw) {
    const p = roots.get(row.canonical_politician_id || "");
    if (p) roots.set(row.id, p);
  }
  const replies = Map.groupBy(answers || [], (a) => a.question_id);
  const questions = [...current, ...past]
    .flatMap((q) => {
      const person = roots.get(q.politician_id);
      if (!person) return [];
      const responses = answers
        ? (replies
            .get(q.id)
            ?.filter((a) => a.politician_id === q.politician_id) ?? [])
        : null;
      return [{ ...q, person, responses }];
    })
    .sort(
      (a, b) =>
        b.week_number - a.week_number ||
        b.net_upvotes - a.net_upvotes ||
        b.created_at.localeCompare(a.created_at),
    );
  return { week, people, questions, available: !!answers };
}
// Share cold reads between simultaneous preview tabs, even across dev recompiles.
type Snapshot = { until: number; data: ReturnType<typeof load> };
const runtime = globalThis as typeof globalThis & { whyPaths?: Snapshot };
export function records() {
  if (!runtime.whyPaths || runtime.whyPaths.until < Date.now()) {
    runtime.whyPaths = {
      until: Date.now() + 60000,
      data: load().catch((e) => {
        delete runtime.whyPaths;
        throw e;
      }),
    };
  }
  return runtime.whyPaths.data;
}
export type Person = Awaited<ReturnType<typeof load>>["people"][number];
export type Question = Awaited<ReturnType<typeof load>>["questions"][number];
