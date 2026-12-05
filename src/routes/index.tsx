import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "@/components/landing";
import { getHostKind, talkHref } from "@/lib/app-host";
import { TALK_META, TalkPage } from "./talk";

const DESCRIPTION =
  "Ora is an AI coach for acne that keeps coming back. Talk it through, see your patterns and possible triggers, and understand your skin. Not a doctor.";

export const Route = createFileRoute("/")({
  // On the app host, "/" is the Talk page; everywhere else it's the landing page.
  beforeLoad: async () => ({ hostKind: await getHostKind() }),
  head: ({ match }) => ({
    meta:
      match.context.hostKind === "app"
        ? TALK_META
        : [
            { title: "Ora – AI coach for acne that keeps coming back" },
            { name: "description", content: DESCRIPTION },
            { property: "og:title", content: "Ora – AI coach for acne that keeps coming back" },
            { property: "og:description", content: DESCRIPTION },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:title", content: "Ora – AI coach for acne that keeps coming back" },
            { name: "twitter:description", content: DESCRIPTION },
          ],
  }),
  component: Home,
});

function Home() {
  const { hostKind } = Route.useRouteContext();
  if (hostKind === "app") return <TalkPage />;
  return <Landing talkHref={talkHref(hostKind)} />;
}
