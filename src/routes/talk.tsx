import { createFileRoute } from "@tanstack/react-router";
import { TalkPage } from "@/components/talk-page";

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
