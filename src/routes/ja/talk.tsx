import { createFileRoute } from "@tanstack/react-router";
import { TalkPage } from "@/components/talk-page";

const TITLE = "Oraと話す – ニキビの最初の手がかりを見つけよう";
const DESCRIPTION = "AIニキビコーチのOraと少し話して、ニキビのきっかけになっていそうなことを見つけましょう。";

export const Route = createFileRoute("/ja/talk")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:locale", content: "ja_JP" },
      { name: "twitter:title", content: TITLE },
    ],
  }),
  component: TalkPage,
});
