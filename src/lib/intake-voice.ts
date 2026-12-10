import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Ora's voice for the welcome questions: plays a short list of clips in order (her reaction, then
 * the question). One audio element is reused, so once it has played from a tap (Let's go), the
 * browser lets it keep playing on later screens.
 */
export function useIntakeVoice() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const queue = useRef<string[]>([]);
  const [muted, setMutedState] = useState(false);
  const mutedRef = useRef(false);

  const element = useCallback(() => {
    if (!audio.current) {
      const el = new Audio();
      el.addEventListener("ended", () => {
        const next = queue.current.shift();
        if (next && !mutedRef.current) {
          el.src = next;
          void el.play().catch(() => {});
        }
      });
      audio.current = el;
    }
    return audio.current;
  }, []);

  const stop = useCallback(() => {
    queue.current = [];
    audio.current?.pause();
  }, []);

  /** Play these clips in order, replacing anything playing now. */
  const play = useCallback(
    (sources: string[]) => {
      const el = element();
      el.pause();
      queue.current = [...sources];
      if (mutedRef.current) return;
      const first = queue.current.shift();
      if (!first) return;
      el.src = first;
      // The browser may refuse (no tap yet); the text is on screen anyway.
      void el.play().catch(() => {});
    },
    [element],
  );

  const setMuted = useCallback(
    (value: boolean) => {
      mutedRef.current = value;
      setMutedState(value);
      if (value) stop();
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  return { play, stop, muted, setMuted };
}

/**
 * "Tap to talk": records from the microphone until stopped (at most 90 seconds, then onLimit),
 * and returns the recording as base64 with its type, for speech to text.
 */
export function useTalk(onLimit: () => void) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);
  const limit = useRef(onLimit);
  limit.current = onLimit;

  const release = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    recorder.current?.stream.getTracks().forEach((track) => track.stop());
  }, []);

  const start = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const type = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    chunks.current = [];
    rec.addEventListener("dataavailable", (event) => {
      if (event.data.size) chunks.current.push(event.data);
    });
    rec.start();
    recorder.current = rec;
    setRecording(true);
    timer.current = window.setTimeout(() => limit.current(), 90_000);
  }, []);

  const stop = useCallback(
    () =>
      new Promise<{ audio: string; type: string } | null>((resolve) => {
        const rec = recorder.current;
        if (!rec || rec.state === "inactive") return resolve(null);
        rec.addEventListener(
          "stop",
          () => {
            release();
            const type = (rec.mimeType || "audio/webm").split(";")[0];
            const blob = new Blob(chunks.current, { type });
            if (!blob.size) return resolve(null);
            const reader = new FileReader();
            reader.onload = () => resolve({ audio: String(reader.result).split(",")[1] ?? "", type });
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          },
          { once: true },
        );
        rec.stop();
        setRecording(false);
      }),
    [release],
  );

  useEffect(
    () => () => {
      if (recorder.current?.state === "recording") recorder.current.stop();
      release();
    },
    [release],
  );

  return { recording, start, stop };
}
