import { useEffect, useState, type ComponentType } from "react";

/** The Talk page (/talk and /ja/talk). The call screen uses the microphone, so it only loads in the browser. */
export function TalkPage() {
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
