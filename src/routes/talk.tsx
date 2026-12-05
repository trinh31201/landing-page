import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/talk")({
  head: () => ({
    meta: [
      { title: "Talk to Ora – find the first clue for your acne" },
      { property: "og:title", content: "Talk to Ora – find the first clue for your acne" },
      {
        property: "og:description",
        content: "Have a short conversation with Ora, your personal AI acne coach, and find possible triggers.",
      },
      { name: "twitter:title", content: "Talk to Ora – find the first clue for your acne" },
      {
        name: "description",
        content: "Talk to Ora for a few minutes. It will look for patterns in your acne story.",
      },
    ],
  }),
  component: TalkPage,
});

function TalkPage() {
  // Ora now lives at app.oracompanion.com. Send old /talk links there.
  useEffect(() => {
    window.location.replace("https://app.oracompanion.com");
  }, []);
  return (
    <div className="flex min-h-dvh items-center justify-center bg-white p-6 text-center">
      <p>
        Taking you to Ora… <a href="https://app.oracompanion.com">Open Ora</a>
      </p>
    </div>
  );
}
