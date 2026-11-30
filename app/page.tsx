import type { Metadata } from "next";
import { PoliticianDirectory } from "@/components/home/politician-directory";
import { faceBody, faceDisplay } from "@/components/home/fonts";
import { getDirectoryPage } from "@/lib/directory/server";
import { getHomeQuestions } from "@/lib/home/questions";
import { HomeFollowingProvider } from "@/components/home/home-following";
import { HomeQuestions } from "@/components/home/home-questions";
import styles from "@/components/home/home.module.css";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "WhyTho? Find a politician. Ask a question.",
  description: "Find U.S. politicians by name, state, or office. Ask questions, vote for the ones you want answered, and see their official responses.",
};

export default async function HomePage() {
  const [initialPage, questions] = await Promise.all([
    getDirectoryPage({ q: "", state: "", office: "" }, undefined, true),
    getHomeQuestions().catch(error => {
      console.error("Homepage questions unavailable", error);
      return null;
    }),
  ]);
  return <main className={`${styles.theme} ${styles.shell} ${faceDisplay.variable} ${faceBody.variable}`}>
    <div className={styles.container}>
      <HomeFollowingProvider>
        <HomeQuestions questions={questions ?? []} unavailable={questions === null} suggestedRecipients={initialPage.people.slice(0, 5).map(({ slug, full_name, office, state }) => ({ slug, full_name, office, state }))} />
        <PoliticianDirectory initialPage={initialPage} homepage />
      </HomeFollowingProvider>
      <section id="how-it-works" className={styles.howItWorks} aria-labelledby="how-title">
        <h2 id="how-title">Your questions.<br />On the record.</h2>
        <div className={styles.steps}>
          <div><h3>01. Find your politician</h3><p>Search for a name, your state, or an office. Open a profile to see what people are asking.</p></div>
          <div><h3>02. Ask. Or add your vote.</h3><p>Submit a question or vote for one you want answered. Public support helps questions rise.</p></div>
          <div><h3>03. Follow the response</h3><p>Read official replies and clearly labeled AI analysis. Past weeks stay on the record.</p></div>
        </div>
      </section>
    </div>
  </main>;
}
