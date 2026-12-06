"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Line, Speaker, VoiceSession, VoiceState } from "./types";

const SCRIPT: Line[] = [
  { speaker: "user", text: "Hey Hans, anything important this morning?" },
  {
    speaker: "hans",
    text: "Good morning. You have an unread email from your landlord about the lease renewal. It looks time-sensitive.",
  },
  { speaker: "user", text: "Can you draft a reply saying I'll call tomorrow?" },
  { speaker: "hans", text: "Done. The draft is ready. Should I send it?" },
  { speaker: "user", text: "Yes, send it." },
  { speaker: "hans", text: "Sent. I'll remind you to call at ten tomorrow." },
];

const MS_PER_WORD: Record<Speaker, number> = { hans: 260, user: 300 };
const PAUSE_BETWEEN_LINES = 1100;
const PAUSE_BEFORE_LOOP = 3500;

const IDLE: VoiceState = { speaker: null, text: "", spokenWords: 0, previous: null };

/** Plays a scripted conversation on a loop, simulating speech loudness. */
export function useDemoSession(): VoiceSession {
  const [state, setState] = useState<VoiceState>(IDLE);
  const speakingRef = useRef(false);
  const smoothed = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => timers.push(setTimeout(resolve, ms)));

    async function run() {
      await wait(800);
      while (!cancelled) {
        let previous: Line | null = null;
        for (const line of SCRIPT) {
          const words = line.text.split(" ");
          speakingRef.current = true;
          for (let i = 1; i <= words.length && !cancelled; i++) {
            setState({ speaker: line.speaker, text: line.text, spokenWords: i, previous });
            await wait(MS_PER_WORD[line.speaker]);
          }
          speakingRef.current = false;
          await wait(500);
          if (cancelled) return;
          previous = line;
          setState({ ...IDLE, previous });
          await wait(PAUSE_BETWEEN_LINES);
        }
        await wait(PAUSE_BEFORE_LOOP);
        if (!cancelled) setState(IDLE);
        await wait(600);
      }
    }

    run();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  // Fake a speech envelope: a few overlapping "syllable" waves plus jitter,
  // smoothed so it rises and falls like a real voice.
  const getLevel = useCallback(() => {
    const t = performance.now() / 1000;
    const target = speakingRef.current
      ? 0.35 +
        0.3 * Math.abs(Math.sin(t * 9.1)) * Math.abs(Math.sin(t * 2.3)) +
        0.2 * Math.abs(Math.sin(t * 13.7 + 1)) +
        0.15 * Math.random()
      : 0;
    smoothed.current += (target - smoothed.current) * 0.18;
    return Math.min(1, smoothed.current);
  }, []);

  return { state, getLevel };
}
