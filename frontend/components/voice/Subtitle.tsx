"use client";

import { SPEAKER_LABEL, type Line, type Speaker, type VoiceState } from "./types";

/**
 * Live captions: the previous line dimmed above, the current one below.
 * The whole line is laid out up front with unspoken words invisible, so the
 * panel opens at its final size and words fade in place instead of reflowing.
 */
export function Subtitle({ speaker, text, spokenWords, previous }: VoiceState) {
  // Between lines, keep the finished line on screen so it can fade out.
  const leaving = !speaker && previous;

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-4 px-4" aria-live="polite">
      <div className="flex min-h-6 items-end">
        {previous && <PreviousLine key={`${previous.speaker}-${previous.text}`} {...previous} />}
      </div>
      <div className="relative flex min-h-36 w-full items-start justify-center">
        {speaker ? (
          <CurrentLine key={`${speaker}-${text}`} speaker={speaker} text={text} spokenWords={spokenWords} />
        ) : leaving ? (
          <CurrentLine
            key={`${leaving.speaker}-${leaving.text}`}
            speaker={leaving.speaker}
            text={leaving.text}
            spokenWords={Infinity}
            exiting
          />
        ) : null}
      </div>
    </div>
  );
}

function CurrentLine({
  speaker,
  text,
  spokenWords,
  exiting = false,
}: {
  speaker: Speaker;
  text: string;
  spokenWords: number;
  exiting?: boolean;
}) {
  const hans = speaker === "hans";
  const words = text.split(" ");
  const last = Math.min(spokenWords, words.length) - 1;

  return (
    <figure
      aria-hidden={exiting}
      className={`${exiting ? "subtitle-out" : "subtitle-in"} relative flex max-w-full flex-col items-center gap-2.5 px-7 py-4 text-center ${
        hans ? "caption-hans" : "caption-user"
      }`}
    >
      <figcaption
        className={`flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.35em] ${
          hans ? "text-sky-300/80" : "text-amber-300/80"
        }`}
      >
        <span
          className={`inline-block size-1.5 ${
            hans ? "rotate-45 bg-sky-300 shadow-[0_0_8px_var(--color-sky-300)]" : "rounded-full bg-amber-300"
          }`}
        />
        {SPEAKER_LABEL[speaker]}
      </figcaption>
      <p
        className={`text-balance ${
          hans
            ? "text-xl leading-relaxed font-light tracking-wide text-sky-50 sm:text-2xl [text-shadow:0_0_18px_rgba(56,189,248,0.45)]"
            : "text-lg leading-relaxed text-amber-50/90 italic sm:text-xl"
        }`}
      >
        {words.map((word, i) => (
          <span
            key={i}
            className={`word ${i < spokenWords ? "word-shown" : ""} ${
              i === last && !exiting ? (hans ? "text-white" : "text-amber-100") : ""
            }`}
          >
            {word}{" "}
          </span>
        ))}
      </p>
    </figure>
  );
}

function PreviousLine({ speaker, text }: Line) {
  const hans = speaker === "hans";
  return (
    <p className="fade-in line-clamp-1 max-w-full text-center text-sm text-white/30">
      <span
        className={`mr-2 font-mono text-[10px] uppercase tracking-[0.3em] ${
          hans ? "text-sky-300/40" : "text-amber-300/40"
        }`}
      >
        {SPEAKER_LABEL[speaker]}
      </span>
      {text}
    </p>
  );
}
