export function Info({
  about,
  home,
  involvement,
}: {
  about: boolean;
  home: string;
  involvement: string;
}) {
  return about ? (
    <div className="story">
      <div className="intro">
        <h1>
          About WhyTho<span>?</span>
        </h1>
        <p>
          When rent goes up or a street floods again, chances are someone else
          is asking the same question. WhyTho gives you a way to ask it
          together.
        </p>
      </div>
      <section>
        <h2>Find common ground</h2>
        <p>
          Start with <a href={home}>an issue you care about</a>. Read what other
          people want to know, even when they see the problem differently. Vote
          for the question you want answered or ask your own.
        </p>
      </section>
      <section>
        <h2>Hold officials accountable</h2>
        <p>
          Every question goes on the public record with the name of the
          politician it addresses. Voting starts fresh each Monday. Past
          questions stay visible alongside official replies, so you can see what
          each politician has answered over time.
        </p>
      </section>
      <section>
        <h2>Get involved</h2>
        <p>
          Want to do more than ask? We’re building{" "}
          <a href={involvement}>a guide to getting involved</a>, from speaking
          at a public meeting to joining others working on the same issue.
        </p>
      </section>
    </div>
  ) : (
    <div className="story coming">
      <div className="intro">
        <div>
          <strong>Coming soon</strong>
          <h1>Get involved</h1>
        </div>
        <p>
          Find ways to act on the issues you care about. You’ll be able to look
          up public meetings, see where to share your views, and find groups
          working on the same problems.
        </p>
      </div>
      <a className="primary" href={home}>
        Explore questions
      </a>
    </div>
  );
}
