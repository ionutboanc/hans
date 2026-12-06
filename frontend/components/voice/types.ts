export type Speaker = "hans" | "user";

export type Line = { speaker: Speaker; text: string };

/** What the UI needs to know about the conversation at any moment. */
export type VoiceState = {
  /** Who is currently speaking, or null when nobody is. */
  speaker: Speaker | null;
  /** The line currently being spoken. */
  text: string;
  /** How many words of `text` have been spoken so far. */
  spokenWords: number;
  /** The last finished line, shown dimmed for context. */
  previous: Line | null;
};

/**
 * A source of voice activity. The demo implements this today; a real
 * audio session (mic + Hans' TTS stream) will implement it later.
 */
export type VoiceSession = {
  state: VoiceState;
  /** Current loudness, 0..1. Read every animation frame, so it must be cheap. */
  getLevel: () => number;
};

export const SPEAKER_LABEL: Record<Speaker, string> = {
  hans: "Hans",
  user: "You",
};
