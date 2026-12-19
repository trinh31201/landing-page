import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "@/components/landing";

const TITLE = "Ora – 繰り返すニキビのためのAIコーチ";
const DESCRIPTION =
  "Oraは、繰り返すニキビのためのAIコーチです。話したりチャットしたりしながら、パターンやきっかけになっていそうなことを見つけ、自分の肌を理解できます。医師ではありません。";

export const Route = createFileRoute("/ja/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "ja_JP" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [
      { rel: "alternate", hrefLang: "en", href: "https://www.oracompanion.com/" },
      { rel: "alternate", hrefLang: "ja", href: "https://www.oracompanion.com/ja" },
    ],
  }),
  component: Landing,
});
