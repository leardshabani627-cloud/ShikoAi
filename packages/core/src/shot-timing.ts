import type { Shot } from "./shot-list";
import type { WordTiming } from "./timing";

/** A shot with its window on the timeline, in seconds. */
export interface TimedShot extends Shot {
  t: number;
  end: number;
}

/** The shot's cue line has no words: the director pointed past the script. */
export class CueNotFoundError extends Error {
  constructor(readonly cueLine: number, readonly cueWord: string) {
    super(`No spoken line ${cueLine} for the cue "${cueWord}"`);
    this.name = "CueNotFoundError";
  }
}

/** Cuts land this long before their cue word, so the picture leads the voice. */
const LEAD = 0.2;
/** No shot is shorter than this; a closer cue is pushed later. */
const MIN_SHOT = 1.0;

/** Letters and digits only, lower case: how cue words and display words are compared. */
export function wordKey(word: string): string {
  return word.toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]/gu, "");
}

/** When the cue word is said: the first word of the line starting with it, else the line's first word. */
export function cueTime(words: readonly WordTiming[], cueLine: number, cueWord: string): number {
  const line = words.filter((word) => word.line === cueLine);
  const first = line[0];
  if (!first) throw new CueNotFoundError(cueLine, cueWord);

  const key = wordKey(cueWord);
  const hit = key ? line.find((word) => wordKey(word.w).startsWith(key)) : undefined;
  return (hit ?? first).s;
}

/**
 * Places every shot on the timeline: the first at 0, each next one LEAD before its cue word (never
 * closer than MIN_SHOT to the previous one), the last one ending at `seconds`.
 */
export function timeShots(shots: readonly Shot[], words: readonly WordTiming[], seconds: number): TimedShot[] {
  const starts: number[] = [];
  shots.forEach((shot, index) => {
    const previous = starts[index - 1];
    if (previous === undefined) {
      starts.push(0);
      return;
    }
    const wanted = Math.max(0, cueTime(words, shot.cueLine, shot.cueWord) - LEAD);
    starts.push(Math.min(Math.max(wanted, previous + MIN_SHOT), seconds - MIN_SHOT));
  });

  return shots.map((shot, index) => ({
    ...shot,
    t: round(starts[index] ?? 0),
    end: round(starts[index + 1] ?? seconds),
  }));
}

function round(seconds: number): number {
  return Math.round(seconds * 1000) / 1000;
}
