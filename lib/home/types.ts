import type { ProfileAnswerCorrection, ProfileAnswerMedia } from "@/lib/profile/types";

export type HomeOfficialResponse = {
  id: string;
  body: string;
  answer_type: "direct" | "team_statement";
  is_disputed: boolean;
  answer_media?: ProfileAnswerMedia[];
  answer_corrections?: ProfileAnswerCorrection[];
};

export type HomeQuestion = {
  id: string;
  body: string;
  netUpvotes: number;
  weekNumber: number;
  href: string;
  topic?: string;
  /** Null confirms no public official response. An absent value leaves the status unknown. */
  response?: HomeOfficialResponse | null;
  politician: {
    id: string;
    slug: string;
    name: string;
    office: string | null;
    state: string | null;
  };
};
