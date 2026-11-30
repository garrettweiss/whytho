import "server-only";

import { unstable_cache } from "next/cache";
import { safeAnswerMediaUrl } from "@/components/answers/media-url";
import { loadCanonicalPeople } from "@/lib/identity/public";
import { isValidIsoWeek } from "@/lib/profile/helpers";
import type { ProfileAnswerMedia } from "@/lib/profile/types";
import { createPublicClient } from "@/lib/supabase/server";
import type { HomeOfficialResponse, HomeQuestion } from "./types";

const QUESTION_COUNT = 6;
const QUERY_PAGE_SIZE = 24;
const CACHE_OPTIONS = { revalidate: 300, tags: ["politician-profile", "politician-identity"] };

const getRankedHomeQuestions = unstable_cache(async () => {
  const supabase = createPublicClient();
  const signal = AbortSignal.timeout(8_000);
  const { data: weekNumber, error: weekError } = await supabase.rpc("current_week_number").abortSignal(signal);
  if (weekError || typeof weekNumber !== "number" || !isValidIsoWeek(weekNumber)) {
    throw new Error("Homepage question week unavailable");
  }

  const questions: HomeQuestion[] = [];
  let featuredSourceId: string | undefined;
  for (let offset = 0; questions.length < QUESTION_COUNT; offset += QUERY_PAGE_SIZE) {
    const { data, error } = await supabase.from("questions")
      .select("id,body,net_upvotes,politician_id,politicians!inner(is_test)")
      .eq("week_number", weekNumber)
      .eq("status", "active")
      .eq("source", "user")
      .eq("is_seeded", false)
      .eq("politicians.is_test", false)
      .or("is_active.eq.true,canonical_politician_id.not.is.null", { referencedTable: "politicians" })
      .order("net_upvotes", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + QUERY_PAGE_SIZE - 1)
      .abortSignal(signal);
    if (error || !data) throw new Error("Homepage questions unavailable");
    const people = await loadCanonicalPeople(supabase, data.map((question) => question.politician_id), signal);

    for (const question of data) {
      const person = people.get(question.politician_id);
      if (!person?.is_active || person.is_test || questions.some(({ id }) => id === question.id)) continue;
      featuredSourceId ??= question.politician_id;
      questions.push({
        id: question.id,
        body: question.body,
        netUpvotes: question.net_upvotes,
        weekNumber,
        href: `/${person.slug}?week=${weekNumber}#question-${question.id}`,
        politician: {
          id: person.id,
          slug: person.slug,
          name: person.full_name,
          office: person.office ?? person.candidate_office,
          state: person.state,
        },
      });
      if (questions.length === QUESTION_COUNT) break;
    }
    if (data.length < QUERY_PAGE_SIZE) break;
  }
  return { questions, featuredSourceId };
}, ["public-home-weekly-questions-v2"], CACHE_OPTIONS);

const getFeaturedResponse = unstable_cache(async (
  questionId: string,
  sourcePoliticianId: string,
  weekNumber: number,
): Promise<HomeOfficialResponse | null> => {
  const { data, error } = await createPublicClient().from("questions")
    .select(`official_answers:answers(id,body,answer_type,is_disputed,
      answer_media(id,media_type,public_url,file_name),
      answer_corrections(id,body,created_at))`)
    .eq("id", questionId)
    .eq("politician_id", sourcePoliticianId)
    .eq("week_number", weekNumber)
    .eq("status", "active")
    // Match the original profile bound to the question, even when it resolves to a different canonical profile.
    .eq("official_answers.politician_id", sourcePoliticianId)
    .eq("official_answers.is_draft", false)
    .eq("official_answers.is_ai_generated", false)
    .in("official_answers.answer_type", ["direct", "team_statement"])
    .order("created_at", { referencedTable: "official_answers", ascending: false })
    .order("id", { referencedTable: "official_answers", ascending: true })
    .limit(1, { referencedTable: "official_answers" })
    .limit(24, { referencedTable: "official_answers.answer_media" })
    .order("created_at", { referencedTable: "official_answers.answer_corrections", ascending: true })
    .order("id", { referencedTable: "official_answers.answer_corrections", ascending: true })
    .abortSignal(AbortSignal.timeout(5_000))
    .maybeSingle();
  if (error || !data) throw new Error("Featured question response unavailable");
  const response = data.official_answers[0];
  if (!response) return null;
  const { id, body, answer_type, is_disputed, answer_corrections } = response;
  if (answer_type !== "direct" && answer_type !== "team_statement") {
    throw new Error("Unexpected featured question response type");
  }
  const answer_media = response.answer_media.flatMap((media): ProfileAnswerMedia[] => {
    const public_url = safeAnswerMediaUrl(media.public_url);
    const { id, media_type, file_name } = media;
    if (!public_url || (media_type !== "image" && media_type !== "video" && media_type !== "audio")) return [];
    return [{ id, media_type, public_url, file_name }];
  });
  return { id, body, answer_type, is_disputed, answer_media, answer_corrections };
}, ["public-home-featured-response-v1"], CACHE_OPTIONS);

export async function getHomeQuestions(): Promise<HomeQuestion[]> {
  const { questions, featuredSourceId } = await getRankedHomeQuestions();
  const [featured, ...trending] = questions;
  if (!featured || !featuredSourceId) return questions;

  try {
    const response = await getFeaturedResponse(featured.id, featuredSourceId, featured.weekNumber);
    return [{ ...featured, response }, ...trending];
  } catch (error) {
    console.error("Featured question response unavailable", error);
    return questions;
  }
}
