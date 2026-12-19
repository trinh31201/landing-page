import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "@/components/landing";

const DESCRIPTION =
  "Ora is an AI coach for acne that keeps coming back. Talk it through, see your patterns and possible triggers, and understand your skin. Not a doctor.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ora – AI coach for acne that keeps coming back" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Ora – AI coach for acne that keeps coming back" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Ora – AI coach for acne that keeps coming back" },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [
      { rel: "alternate", hrefLang: "en", href: "https://www.oracompanion.com/" },
      { rel: "alternate", hrefLang: "ja", href: "https://www.oracompanion.com/ja" },
    ],
  }),
  component: Landing,
});
