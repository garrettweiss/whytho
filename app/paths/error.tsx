"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main
      className="paths"
      style={{
        padding: "10vw",
        minHeight: "100vh",
        background: "#142ee8",
        color: "white",
        fontSize: 24,
      }}
    >
      <h1>Public records are temporarily unavailable.</h1>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
