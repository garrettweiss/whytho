import { Check } from "lucide-react";
import { AnswerMediaDisplay } from "@/components/answers/answer-media-display";
import type { HomeQuestion } from "@/lib/home/types";
import styles from "./home.module.css";

export function HomeQuestionResponse({ response, politicianName }: {
  response: HomeQuestion["response"];
  politicianName: string;
}) {
  if (response === undefined) {
    return <p className={styles.homeResponse} data-state="unavailable">Response status is temporarily unavailable.</p>;
  }

  if (response === null) {
    return <p className={styles.homeResponse} data-state="unanswered">
      <strong className={styles.homeResponseLabel}><span className={styles.responseBang} aria-hidden="true">!!</span> No official response yet</strong>
    </p>;
  }

  return <section className={styles.homeResponse} data-state="answered" aria-labelledby="featured-response-title">
    <h3 id="featured-response-title" className={styles.homeResponseLabel}>
      <Check size={18} strokeWidth={3} aria-hidden="true" />
      {response.answer_type === "team_statement" ? `Response from ${politicianName}’s office` : "Official response"}
    </h3>
    {response.is_disputed && <p className={styles.homeResponseMeta}>Disputed: under review</p>}
    {response.body && <p className={styles.homeResponseBody}>{response.body}</p>}
    {response.answer_media?.length ? <AnswerMediaDisplay media={response.answer_media} /> : null}
    {response.answer_corrections?.map(correction => <div className={styles.homeResponseCorrection} key={correction.id}>
      <p className={styles.homeResponseMeta}>Correction from {politicianName}’s office</p>
      <p className={styles.homeResponseBody}>{correction.body}</p>
    </div>)}
  </section>;
}
