"use client";

import { Subtitle } from "./Subtitle";
import { useDemoSession } from "./useDemoSession";
import { VoiceLogo } from "./VoiceLogo";
import { VoiceOrb } from "./VoiceOrb";

const STATUS = {
  hans: "Speaking",
  user: "Listening",
  idle: "Standing by",
} as const;

export function VoiceInterface() {
  // Swap this for a real audio session once the backend exists.
  const { state, getLevel } = useDemoSession();
  const status = STATUS[state.speaker ?? "idle"];

  return (
    <>
      <div className="flex flex-col items-center">
        {/* The wordmark floats across the middle of the orb, like in the logo. */}
        <div className="relative -my-[3vh]">
          <VoiceOrb speaker={state.speaker} getLevel={getLevel} />
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2">
            <VoiceLogo speaker={state.speaker} getLevel={getLevel} />
          </div>
        </div>
        <p className="font-mono text-xs uppercase tracking-[0.4em] text-sky-200/50">
          {status}
        </p>
      </div>
      <Subtitle {...state} />
    </>
  );
}
