import { useEffect, useState, type ComponentType } from "react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/talk")({
  head: () => ({
    meta: [
      { title: "Talk to Ora – AI coach for acne" },
      {
        name: "description",
        content: "Talk to Ora for a few minutes. It will look for patterns in your acne story.",
      },
    ],
  }),
  component: TalkPage,
});

function TalkPage() {
  // The call screen uses the microphone, so it only loads in the browser.
  const [Screen, setScreen] = useState<ComponentType | null>(null);
  useEffect(() => {
    let active = true;
    import("@/components/call-screen").then((mod) => {
      if (active) setScreen(() => mod.default);
    });
    return () => {
      active = false;
    };
  }, []);
  if (!Screen) return <div className="min-h-dvh bg-white" />;
  return <Screen />;
}
