import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { Analytics } from "@vercel/analytics/react";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import appCss from "../styles.css?url";

const DESCRIPTION =
  "Ora is your personal AI acne coach. Talk it through, discover possible acne triggers and understand your skin. Not a doctor.";

const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("ora-theme");var dark=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(dark){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){}})();`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Ora – Your Personal AI Acne Coach" },
      { name: "description", content: DESCRIPTION },
      { name: "theme-color", content: "#FAF6F0", media: "(prefers-color-scheme: light)" },
      { name: "theme-color", content: "#1A221E", media: "(prefers-color-scheme: dark)" },
      { property: "og:title", content: "Ora – Your Personal AI Acne Coach" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Ora – Your Personal AI Acne Coach" },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700&family=Figtree:ital,wght@0,400;0,500;0,600;1,400&display=swap",
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
    scripts: [{ children: THEME_SCRIPT }],
  }),
  component: RootDocument,
});

function RootDocument() {
  const lang = useLang();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
        <Analytics />
      </body>
    </html>
  );
}
